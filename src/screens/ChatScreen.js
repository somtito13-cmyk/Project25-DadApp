import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';
import { useAuth } from '../contexts/AuthContext';
import {
  getMessages,
  sendMessage,
  subscribeToMessages,
  unsubscribeFromMessages,
  markAsRead,
} from '../services/messaging';

const PAGE_SIZE = 50;

// Time gap threshold for showing timestamps between message groups (5 minutes)
const TIMESTAMP_GAP_MS = 5 * 60 * 1000;

function formatMessageTime(dateStr) {
  const date = new Date(dateStr);
  return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

function formatGroupDate(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffDays = Math.floor((now - date) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) {
    return date.toLocaleDateString(undefined, { weekday: 'long' });
  }
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function getInitials(name) {
  if (!name) return '?';
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function ChatScreen({ route, navigation }) {
  const { conversationId, title, conversationType, guardianName } = route.params;
  const { user } = useAuth();

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const flatListRef = useRef(null);
  const subscriptionRef = useRef(null);

  // Load initial messages
  const loadMessages = useCallback(async () => {
    if (!conversationId) return;
    try {
      const data = await getMessages(conversationId, PAGE_SIZE, 0);
      setMessages(data);
      setHasMore(data.length === PAGE_SIZE);
    } catch (err) {
      console.warn('Failed to load messages:', err);
    } finally {
      setIsLoading(false);
    }
  }, [conversationId]);

  // Load older messages (pagination)
  const loadMore = useCallback(async () => {
    if (!hasMore || isLoading) return;
    try {
      const data = await getMessages(conversationId, PAGE_SIZE, messages.length);
      if (data.length < PAGE_SIZE) setHasMore(false);
      // Prepend older messages
      setMessages((prev) => [...data, ...prev]);
    } catch (err) {
      console.warn('Failed to load more messages:', err);
    }
  }, [conversationId, messages.length, hasMore, isLoading]);

  // Subscribe to realtime messages
  useEffect(() => {
    loadMessages();

    subscriptionRef.current = subscribeToMessages(conversationId, (newMsg) => {
      // Only add if not already present (avoid duplicates from own sends)
      setMessages((prev) => {
        if (prev.some((m) => m.id === newMsg.id)) return prev;
        return [...prev, newMsg];
      });
    });

    return () => {
      unsubscribeFromMessages(subscriptionRef.current);
    };
  }, [conversationId, loadMessages]);

  // Mark as read on mount and when new messages arrive
  useEffect(() => {
    if (user?.id && conversationId) {
      markAsRead(conversationId, user.id).catch(() => {});
    }
  }, [user?.id, conversationId, messages.length]);

  // Set up header
  useEffect(() => {
    navigation.setOptions({
      headerTitle: title || 'Chat',
      headerRight: () => (
        <TouchableOpacity onPress={handleReport} style={styles.headerButton}>
          <Ionicons name="flag-outline" size={22} color={COLORS.textSecondary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation, title]);

  const handleReport = () => {
    Alert.alert(
      'Report Conversation',
      'Are you sure you want to report this conversation? Our safety team will review it.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          style: 'destructive',
          onPress: () => {
            // TODO: Implement report API call
            Alert.alert('Reported', 'Thank you. Our safety team will review this conversation.');
          },
        },
      ]
    );
  };

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isSending || !user?.id) return;

    setInput('');
    setIsSending(true);

    try {
      const sent = await sendMessage(conversationId, user.id, text);
      // Add optimistically (realtime sub will deduplicate)
      setMessages((prev) => {
        if (prev.some((m) => m.id === sent.id)) return prev;
        return [...prev, sent];
      });
    } catch (err) {
      console.warn('Failed to send message:', err);
      Alert.alert('Error', 'Failed to send message. Please try again.');
      setInput(text); // Restore input on failure
    } finally {
      setIsSending(false);
    }
  };

  // Determine if a timestamp divider should be shown before a message
  const shouldShowTimestamp = (index) => {
    // Since FlatList is inverted, index 0 is the newest message
    // We work with the reversed array for display
    const reversedMessages = [...messages].reverse();
    const msg = reversedMessages[index];
    if (index === reversedMessages.length - 1) return true; // Always show for first message
    const prevMsg = reversedMessages[index + 1];
    if (!prevMsg) return true;

    const gap = new Date(msg.created_at) - new Date(prevMsg.created_at);
    return Math.abs(gap) > TIMESTAMP_GAP_MS;
  };

  // Check if this is a different day than the previous message
  const isNewDay = (index) => {
    const reversedMessages = [...messages].reverse();
    const msg = reversedMessages[index];
    if (index === reversedMessages.length - 1) return true;
    const prevMsg = reversedMessages[index + 1];
    if (!prevMsg) return true;

    const d1 = new Date(msg.created_at).toDateString();
    const d2 = new Date(prevMsg.created_at).toDateString();
    return d1 !== d2;
  };

  const renderMessage = ({ item, index }) => {
    const isOwn = item.sender_id === user?.id;
    const senderName = item.profiles?.display_name;
    const senderAvatar = item.profiles?.avatar_url;
    const showTimestamp = shouldShowTimestamp(index);
    const showDayHeader = isNewDay(index);
    const reversedMessages = [...messages].reverse();
    const msg = reversedMessages[index];
    if (!msg) return null;

    return (
      <View>
        {/* Day header */}
        {showDayHeader && (
          <View style={styles.dayHeader}>
            <Text style={styles.dayHeaderText}>{formatGroupDate(msg.created_at)}</Text>
          </View>
        )}

        {/* Timestamp divider */}
        {showTimestamp && !showDayHeader && (
          <Text style={styles.timestampDivider}>{formatMessageTime(msg.created_at)}</Text>
        )}

        {/* Message bubble */}
        <View style={[styles.messageBubble, isOwn ? styles.ownBubble : styles.otherBubble]}>
          {/* Other user avatar */}
          {!isOwn && (
            <View style={styles.msgAvatar}>
              {senderAvatar ? (
                <Image source={{ uri: senderAvatar }} style={styles.msgAvatarImg} />
              ) : (
                <View style={[styles.msgAvatarImg, styles.msgAvatarFallback]}>
                  <Text style={styles.msgAvatarText}>{getInitials(senderName)}</Text>
                </View>
              )}
            </View>
          )}

          <View
            style={[
              styles.bubbleContent,
              isOwn ? styles.ownBubbleContent : styles.otherBubbleContent,
            ]}
          >
            <Text style={[styles.messageText, isOwn && styles.ownMessageText]}>
              {msg.content}
            </Text>
            <Text style={[styles.messageTime, isOwn && styles.ownMessageTime]}>
              {formatMessageTime(msg.created_at)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  // Invert the messages for the inverted FlatList
  const invertedMessages = [...messages].reverse();

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        {/* Safety banner for youth conversations */}
        {conversationType === 'mentorship' && (
          <View style={styles.safetyBanner}>
            <Ionicons name="shield-checkmark" size={16} color={COLORS.green} />
            <Text style={styles.safetyText}>
              This conversation is monitored by{' '}
              {guardianName || 'a guardian'} for safety
            </Text>
          </View>
        )}

        {/* Messages */}
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={invertedMessages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            inverted
            contentContainerStyle={styles.messagesContainer}
            onEndReached={loadMore}
            onEndReachedThreshold={0.3}
            ListEmptyComponent={
              <View style={styles.emptyChat}>
                <Ionicons name="chatbubble-ellipses-outline" size={48} color={COLORS.textMuted} />
                <Text style={styles.emptyChatText}>
                  Send a message to start the conversation
                </Text>
              </View>
            }
            // Since the list is inverted, empty component needs to be flipped
            ListEmptyComponentStyle={styles.emptyChatContainer}
          />
        )}

        {/* Input bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="Type a message..."
            placeholderTextColor={COLORS.textMuted}
            multiline
            maxLength={2000}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              (!input.trim() || isSending) && styles.sendButtonDisabled,
            ]}
            onPress={handleSend}
            disabled={!input.trim() || isSending}
          >
            {isSending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={20} color="#fff" />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  flex: {
    flex: 1,
  },
  headerButton: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },

  // Safety banner
  safetyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.green + '15',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.green + '30',
  },
  safetyText: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.green,
    flex: 1,
    fontWeight: FONTS.weights.medium,
  },

  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  // Messages
  messagesContainer: {
    padding: SPACING.md,
    flexGrow: 1,
  },

  // Day headers and timestamps
  dayHeader: {
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  dayHeaderText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.semibold,
    color: COLORS.textMuted,
    backgroundColor: COLORS.bgElevated,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  timestampDivider: {
    textAlign: 'center',
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginVertical: SPACING.sm,
  },

  // Message bubbles
  messageBubble: {
    flexDirection: 'row',
    marginBottom: SPACING.sm,
    alignItems: 'flex-end',
  },
  ownBubble: {
    justifyContent: 'flex-end',
  },
  otherBubble: {
    justifyContent: 'flex-start',
  },
  msgAvatar: {
    marginRight: SPACING.sm,
  },
  msgAvatarImg: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  msgAvatarFallback: {
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  msgAvatarText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.bold,
    color: COLORS.textSecondary,
  },
  bubbleContent: {
    maxWidth: '75%',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  ownBubbleContent: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  otherBubbleContent: {
    backgroundColor: COLORS.bgCard,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  messageText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    lineHeight: 22,
  },
  ownMessageText: {
    color: '#fff',
  },
  messageTime: {
    fontSize: 10,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
    alignSelf: 'flex-end',
  },
  ownMessageTime: {
    color: 'rgba(255,255,255,0.6)',
  },

  // Empty state
  emptyChatContainer: {
    transform: [{ scaleY: -1 }],
  },
  emptyChat: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
    gap: SPACING.md,
  },
  emptyChatText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  // Input bar
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  textInput: {
    flex: 1,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    fontSize: FONTS.sizes.sm,
    color: COLORS.text,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.4,
  },
});

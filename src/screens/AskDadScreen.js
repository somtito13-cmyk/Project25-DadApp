import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING, RADIUS } from '../utils/theme';

const API_URL = '/.netlify/functions/ask-dad';

const QUICK_QUESTIONS = [
  'How do I tie a tie?',
  'What credit score do I need to rent?',
  'How do I check my oil?',
  'What should I bring to a job interview?',
  'How do I unclog a toilet?',
  'How do I file my taxes?',
];

// Fallback responses when AI is unavailable
const DAD_RESPONSES = {
  default: "That's a great question. I'm having a little trouble connecting to my full brain right now, but here's what I'd tell you as a dad:\n\nTake a breath, think it through, and don't be afraid to ask someone in person. Nobody has it all figured out — the ones who seem like they do are just better at asking for help.\n\nIn the meantime, try searching your question in the lesson library. I've got a lot covered there already.",
  tie: "Here's the quick version for a standard Four-in-Hand knot:\n\n1. Drape the tie around your neck, wide end on your right, about 12 inches lower than the narrow end.\n2. Cross the wide end over the narrow end.\n3. Wrap the wide end under the narrow end and back across.\n4. Pull the wide end up through the loop around your neck.\n5. Slide the wide end down through the front knot.\n6. Tighten and adjust.\n\nPro tip: The tip of your tie should hit your belt buckle. Not above, not below.",
  oil: "Checking your oil takes 2 minutes:\n\n1. Park on flat ground. Wait 5 minutes after turning off the engine.\n2. Pop the hood. Find the oil dipstick (usually has a yellow or orange ring).\n3. Pull it out, wipe it clean with a rag.\n4. Put it back in all the way, then pull it out again.\n5. Look at the level — there are two marks (min and max). Oil should be between them.\n6. Check the color — golden/amber is good, dark black means it's time for a change.\n\nChange your oil every 5,000-7,500 miles (check your owner's manual).",
  interview: "Job interview checklist:\n\n1. Research the company — know what they do and mention it.\n2. Dress one level above the job (business casual for a casual job).\n3. Bring 2-3 printed copies of your resume.\n4. Arrive 10-15 minutes early. Not 30, not 2.\n5. Firm handshake, eye contact, smile.\n6. When they ask 'tell me about yourself' — keep it to 60 seconds about your skills and what you bring.\n7. Ask THEM questions: 'What does success look like in this role?' 'What's the team like?'\n8. Send a thank-you email within 24 hours.\n\nNerves are normal. They expect it. Just be honest and prepared.",
};

function getFallbackResponse(question) {
  const q = question.toLowerCase();
  if (q.includes('tie')) return DAD_RESPONSES.tie;
  if (q.includes('oil')) return DAD_RESPONSES.oil;
  if (q.includes('interview') || q.includes('job')) return DAD_RESPONSES.interview;
  return DAD_RESPONSES.default;
}

async function askDadAI(message, history) {
  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, history }),
    });

    if (!res.ok) {
      throw new Error(`API returned ${res.status}`);
    }

    const data = await res.json();
    return data.response;
  } catch (err) {
    console.warn('Ask Dad AI failed, using fallback:', err.message);
    return null;
  }
}

export default function AskDadScreen() {
  const [messages, setMessages] = useState([
    {
      id: '0',
      role: 'dad',
      text: "Hey — I'm here if you need advice. Ask me anything. No question is too basic.\n\nTry one of the quick questions below, or type your own.",
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef();

  const sendMessage = async (text) => {
    if (!text.trim()) return;

    const userMsg = { id: Date.now().toString(), role: 'user', text: text.trim() };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInput('');
    setIsTyping(true);

    // Try AI first, fall back to placeholder responses
    // Send conversation history (skip the initial greeting)
    const historyForAPI = updatedMessages.filter((m) => m.id !== '0');
    let responseText = await askDadAI(text.trim(), historyForAPI);

    if (!responseText) {
      // Fallback — simulate a short delay so it doesn't feel instant
      await new Promise((r) => setTimeout(r, 1000));
      responseText = getFallbackResponse(text);
    }

    const dadMsg = {
      id: (Date.now() + 1).toString(),
      role: 'dad',
      text: responseText,
    };
    setMessages((prev) => [...prev, dadMsg]);
    setIsTyping(false);
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
      >
        {/* Header */}
        <View style={styles.header}>
          <Ionicons name="chatbubbles" size={24} color={COLORS.primary} />
          <Text style={styles.headerTitle}>Ask a Dad</Text>
          <View style={styles.aiBadge}>
            <Text style={styles.aiBadgeText}>AI</Text>
          </View>
        </View>

        {/* Messages */}
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.messagesContainer}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd()}
        >
          {messages.map((msg) => (
            <View
              key={msg.id}
              style={[
                styles.messageBubble,
                msg.role === 'user' ? styles.userBubble : styles.dadBubble,
              ]}
            >
              {msg.role === 'dad' && (
                <View style={styles.dadAvatar}>
                  <Text style={styles.dadAvatarText}>👨</Text>
                </View>
              )}
              <View
                style={[
                  styles.bubbleContent,
                  msg.role === 'user' ? styles.userBubbleContent : styles.dadBubbleContent,
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    msg.role === 'user' && styles.userMessageText,
                  ]}
                >
                  {msg.text}
                </Text>
              </View>
            </View>
          ))}

          {isTyping && (
            <View style={[styles.messageBubble, styles.dadBubble]}>
              <View style={styles.dadAvatar}>
                <Text style={styles.dadAvatarText}>👨</Text>
              </View>
              <View style={[styles.bubbleContent, styles.dadBubbleContent]}>
                <ActivityIndicator size="small" color={COLORS.textSecondary} />
              </View>
            </View>
          )}

          {/* Quick questions (only show at start) */}
          {messages.length === 1 && (
            <View style={styles.quickQuestions}>
              <Text style={styles.quickLabel}>Quick questions:</Text>
              {QUICK_QUESTIONS.map((q) => (
                <TouchableOpacity
                  key={q}
                  style={styles.quickChip}
                  onPress={() => sendMessage(q)}
                >
                  <Text style={styles.quickChipText}>{q}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </ScrollView>

        {/* Input */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            value={input}
            onChangeText={setInput}
            placeholder="Ask anything..."
            placeholderTextColor={COLORS.textMuted}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendButton, !input.trim() && styles.sendButtonDisabled]}
            onPress={() => sendMessage(input)}
            disabled={!input.trim() || isTyping}
          >
            <Ionicons name="send" size={20} color="#fff" />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: SPACING.sm,
  },
  headerTitle: {
    flex: 1,
    fontSize: FONTS.sizes.lg,
    fontWeight: FONTS.weights.bold,
    color: COLORS.text,
  },
  aiBadge: {
    backgroundColor: COLORS.primary + '30',
    borderRadius: RADIUS.sm,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
  },
  aiBadgeText: {
    fontSize: FONTS.sizes.xs,
    fontWeight: FONTS.weights.bold,
    color: COLORS.primary,
  },
  messagesContainer: {
    padding: SPACING.md,
    flexGrow: 1,
  },
  messageBubble: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    alignItems: 'flex-start',
  },
  userBubble: {
    justifyContent: 'flex-end',
  },
  dadBubble: {
    justifyContent: 'flex-start',
  },
  dadAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.bgElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  dadAvatarText: {
    fontSize: 18,
  },
  bubbleContent: {
    maxWidth: '80%',
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
  },
  userBubbleContent: {
    backgroundColor: COLORS.primary,
    borderBottomRightRadius: 4,
  },
  dadBubbleContent: {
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
  userMessageText: {
    color: '#fff',
  },
  quickQuestions: {
    marginTop: SPACING.sm,
    gap: SPACING.sm,
  },
  quickLabel: {
    fontSize: FONTS.sizes.xs,
    color: COLORS.textMuted,
    marginBottom: SPACING.xs,
  },
  quickChip: {
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.full,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.primary + '40',
    alignSelf: 'flex-start',
  },
  quickChipText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
  },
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

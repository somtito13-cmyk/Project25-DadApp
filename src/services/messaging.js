// DadApp — Messaging Service
// Supabase service for conversations and messages
import { supabase } from './supabase';

/**
 * Get all conversations for a user with last message preview
 * Joins conversation_members to get the conversations the user belongs to,
 * then fetches the latest message for each.
 */
export async function getConversations(userId) {
  const { data, error } = await supabase
    .from('conversation_members')
    .select(`
      conversation_id,
      read_at,
      conversations:conversation_id (
        id,
        type,
        created_at,
        conversation_members (
          user_id,
          profiles:user_id (
            id,
            display_name,
            avatar_url,
            role
          )
        ),
        messages (
          id,
          content,
          sender_id,
          created_at
        )
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { foreignTable: 'conversations.messages', ascending: false })
    .limit(1, { foreignTable: 'conversations.messages' });

  if (error) {
    console.error('getConversations error:', error);
    throw error;
  }

  // Transform into a cleaner shape
  return (data || []).map((row) => {
    const convo = row.conversations;
    const lastMessage = convo.messages?.[0] || null;

    // Get the other members (exclude current user)
    const otherMembers = (convo.conversation_members || [])
      .filter((m) => m.user_id !== userId)
      .map((m) => m.profiles);

    // Determine unread status
    const hasUnread = lastMessage
      ? !row.read_at || new Date(lastMessage.created_at) > new Date(row.read_at)
      : false;

    return {
      id: convo.id,
      type: convo.type,
      created_at: convo.created_at,
      otherMembers,
      lastMessage,
      hasUnread,
      read_at: row.read_at,
    };
  }).sort((a, b) => {
    // Sort by last message time, most recent first
    const aTime = a.lastMessage?.created_at || a.created_at;
    const bTime = b.lastMessage?.created_at || b.created_at;
    return new Date(bTime) - new Date(aTime);
  });
}

/**
 * Get paginated messages for a conversation
 */
export async function getMessages(conversationId, limit = 50, offset = 0) {
  const { data, error } = await supabase
    .from('messages')
    .select(`
      id,
      conversation_id,
      sender_id,
      content,
      created_at,
      profiles:sender_id (
        id,
        display_name,
        avatar_url
      )
    `)
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error('getMessages error:', error);
    throw error;
  }

  // Reverse so oldest are first (for display in chat)
  return (data || []).reverse();
}

/**
 * Send a message to a conversation
 */
export async function sendMessage(conversationId, senderId, content) {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: senderId,
      content: content.trim(),
    })
    .select(`
      id,
      conversation_id,
      sender_id,
      content,
      created_at,
      profiles:sender_id (
        id,
        display_name,
        avatar_url
      )
    `)
    .single();

  if (error) {
    console.error('sendMessage error:', error);
    throw error;
  }

  return data;
}

/**
 * Create a new conversation with members
 * @param {string} type - 'direct', 'group', or 'mentorship'
 * @param {string[]} memberIds - array of user IDs to include
 */
export async function createConversation(type, memberIds) {
  // 1. Create the conversation
  const { data: convo, error: convoError } = await supabase
    .from('conversations')
    .insert({ type })
    .select()
    .single();

  if (convoError) {
    console.error('createConversation error:', convoError);
    throw convoError;
  }

  // 2. Add all members
  const members = memberIds.map((userId) => ({
    conversation_id: convo.id,
    user_id: userId,
  }));

  const { error: membersError } = await supabase
    .from('conversation_members')
    .insert(members);

  if (membersError) {
    console.error('createConversation members error:', membersError);
    throw membersError;
  }

  return convo;
}

/**
 * Subscribe to new messages in a conversation via Supabase Realtime
 * @param {string} conversationId
 * @param {function} callback - called with the new message row
 * @returns {object} subscription handle (pass to unsubscribeFromMessages)
 */
export function subscribeToMessages(conversationId, callback) {
  const channel = supabase
    .channel(`messages:${conversationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `conversation_id=eq.${conversationId}`,
      },
      (payload) => {
        callback(payload.new);
      }
    )
    .subscribe();

  return channel;
}

/**
 * Unsubscribe from a Realtime messages channel
 */
export function unsubscribeFromMessages(subscription) {
  if (subscription) {
    supabase.removeChannel(subscription);
  }
}

/**
 * Mark a conversation as read for a user
 */
export async function markAsRead(conversationId, userId) {
  const { error } = await supabase
    .from('conversation_members')
    .update({ read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId);

  if (error) {
    console.error('markAsRead error:', error);
    throw error;
  }
}

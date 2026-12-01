// Messaggi ospite ↔ host. L'app ospiti usa sempre il ruolo 'guest'.
import type { StartConversationInput } from '@/site/firebaseTypes';
import type { ChatMessage, ConversationView, MessagingRole, MessagingStatus } from '@/site/messaging';

import { call } from './callables';

export async function startConversation(input: StartConversationInput): Promise<string> {
  return (await call<{ conversationId: string }>('startConversation', input)).conversationId;
}

export async function listConversations(role: MessagingRole): Promise<ConversationView[]> {
  return (await call<{ conversations: ConversationView[] }>('listConversations', { role })).conversations;
}

/** `after` = epoch ms dell'ultimo messaggio mostrato: tornano solo i nuovi (polling). */
export function getConversation(
  role: MessagingRole,
  conversationId: string,
  after?: number
): Promise<{ conversation: ConversationView; messages: ChatMessage[] }> {
  return call('getConversation', { role, conversationId, after });
}

/** Funzione `sendMessage` (stesso nome del sito: sendChatMessage). */
export async function sendChatMessage(role: MessagingRole, conversationId: string, text: string): Promise<ChatMessage> {
  return (await call<{ message: ChatMessage }>('sendMessage', { role, conversationId, text })).message;
}

export function getMessagingStatus(): Promise<MessagingStatus> {
  return call<MessagingStatus>('getMessagingStatus');
}

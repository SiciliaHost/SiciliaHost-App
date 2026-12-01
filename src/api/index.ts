// Client unico del backend. Le schermate importano da '@/api' e non chiamano mai fetch o
// Firebase da sole.
export * from './errors';
export { searchProperties, getPropertyDetail, getPropertyAvailability, listEvents, getEventDetail } from './public';
export { submitEventProposal, sendHostMessage, sendSupportMessage, type SupportMessagePayload } from './forms';
export { createDirectBooking, getDepositPayment } from './booking';
export { listMyBookings, getMyGuestHubData, redeemGuestHubCode, getMyProfile, updateMyProfile, deleteMyAccount } from './account';
export { startConversation, listConversations, getConversation, sendChatMessage, getMessagingStatus } from './messaging';
export { exchangeGuestHubCode, signInToGuestHub, getGuestHubData, loadGuestHub, GuestHubNotFoundError } from './guestHub';
export { firebaseApp, accountAuth, guestHubAuth, functionsClient, DEFAULT_APP_NAME, GUEST_HUB_APP_NAME } from './firebase';

// Forme dei dati (generate dal sito).
export type * from '@/site/api';
export type * from '@/site/firebaseTypes';

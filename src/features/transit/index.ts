// L'API pubblica della «prossima partenza» AMAT. Istruzioni: README.md di questa cartella.
// Qui si esporta solo ciò che non porta moduli nativi: `TransitButton` costa quanto un pulsante.
// Il componente `NextDepartures` (che usa la posizione e la mappa) si importa da
// '@/features/transit/NextDepartures'.
export { TransitButton, type TransitButtonProps } from './TransitButton';
export type { Destination, Origin, DeparturesResponse, DepartureOption } from './types';

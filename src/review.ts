// The offline build must never read a report or send a response.
export const REVIEW = import.meta.env?.MODE === 'review';

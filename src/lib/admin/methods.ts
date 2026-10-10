// Shared by server code and client forms: keep free of Node-only imports.
export const OFFLINE_METHODS = ["bank_transfer", "bank_deposit", "cash", "cheque", "mobile_money"] as const;
export type OfflineMethod = typeof OFFLINE_METHODS[number];
export const METHOD_LABELS: Record<string, string> = {
  mobile_money: "Mobile Money", card: "Carte bancaire", cash: "Espèces", bank_transfer: "Virement bancaire",
  bank_deposit: "Dépôt en banque", cheque: "Chèque", other: "Autre",
};
export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  paid: "Encaissé", pending: "À confirmer", rejected: "Refusé", failed: "Échoué", refunded: "Remboursé",
};
export const DUE_STATUS_LABELS: Record<string, string> = {
  paid: "Payée", partial: "Partielle", overdue: "En retard", due: "À payer", upcoming: "À venir", cancelled: "Annulée",
};

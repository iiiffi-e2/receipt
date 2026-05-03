export type FrequencyType = "daily" | "weekly" | "custom";

export type ReceiptSchedule = {
  frequencyType: FrequencyType;
  frequencyTarget: number;
  startDate: string;
  endDate: string;
};

export type LedgerLog = {
  logDate: string;
  status: "logged" | "missed";
  createdAt?: string;
};


/**
 * Global Type Definitions for Farm Profit & Expense Manager
 */

export type Currency = 'PKR' | 'INR' | 'USD' | 'EUR' | 'GBP' | 'JPY';
export type Language = 'en' | 'ur' | 'hi' | 'ar' | 'fr' | 'de' | 'ru' | 'zh' | 'ja';

/**
 * [DATA ENTITY]: Crop
 */
export interface Crop {
  id: string;
  name: string;
  startDate: string;
  harvestDate: string;
  area: number;
  originalAreaExpression?: string;
  areaUnit: string; 
  notes?: string;
}

export type ExpenseCategory = string;

/**
 * [DATA ENTITY]: Product
 */
export interface Product {
  id: string;
  name: string;
  type: 'Fertilizer' | 'Pesticide' | 'Insecticide' | 'Other';
  quantityOwned?: string;
  aiResearch?: {
    summary: string;
    howToUse: string;
    advantages: string;
    estimatedPrice: string;
    lastUpdated: string;
  };
}

/**
 * [AUDIT LOG ENTITY]: ExpenseVersion
 */
export interface ExpenseVersion {
  updatedAt: string;
  amount: number;
  category: ExpenseCategory;
  date: string;
  description?: string;
  originalExpression?: string;
}

/**
 * [DATA ENTITY]: Expense
 */
export interface Expense {
  id: string;
  cropId: string;
  category: ExpenseCategory;
  date: string;
  amount: number;
  originalExpression?: string; 
  description?: string;
  voucher?: string; 
  history?: ExpenseVersion[]; 
}

/**
 * [DATA ENTITY]: Sale
 */
export interface Sale {
  id: string;
  cropId: string;
  date: string;
  quantity: number;
  quantityExpression?: string;
  quantityUnit: string;
  rate: number;
  rateExpression?: string;
  totalAmount: number;
  buyerName?: string;
}

/**
 * [DATA ENTITY]: Task
 */
export type TaskActivity = string;
export type RecurrenceType = 'None' | 'Daily' | 'Weekly' | 'Monthly';

export interface TaskHistory {
  timestamp: string;
  status: 'Pending' | 'Completed';
}

export interface Task {
  id: string;
  cropId: string;
  title: string;
  activityType: TaskActivity;
  dueDate: string;
  status: 'Pending' | 'Completed';
  priority: 'Low' | 'Medium' | 'High';
  notes?: string;
  history?: TaskHistory[];
  recurrence?: RecurrenceType;
  lastNotified?: string; // Tracks when a notification was last sent for this task
}

/**
 * [STATE ENTITY]: AppSettings
 */
export interface AppSettings {
  userName: string;
  farmName: string;
  currency: Currency;
  language: Language;
  theme: 'light' | 'dark';
  themeColor: string;
  appName: string;
  appLogo: string;
  defaultAreaUnit: 'Acre' | 'Hectare';
  defaultWeightUnit: 'Kg' | 'Ton' | 'Mound';
  privacyMode: boolean; 
  readOnlyMode: boolean;
  targetProfit: number; 
  country?: string;
  quickAccessEnabled: boolean;
  quickAccessItems: string[];
  backupEmail?: string;
  backupDriveEnabled: boolean;
  notificationsEnabled: boolean;
  lastNotificationCheck?: string;
  hideFooter: boolean;
}

/**
 * [STATE ENTITY]: AppState
 */
export interface AppState {
  crops: Crop[];
  expenses: Expense[];
  sales: Sale[];
  tasks: Task[];
  products: Product[];
  settings: AppSettings;
  categoryBudgets?: Record<string, number>;
}

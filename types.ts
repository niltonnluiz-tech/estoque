export enum Department {
  DASHBOARD = 'Dashboard',
  HR = 'Recursos Humanos',
  IT = 'TI',
  FINANCE = 'Financeiro',
  PEDAGOGICAL = 'Pedagógico',
  TECH_TEAM = 'Equipe Técnica',
  FOOD = 'Alimentação',
  MANAGEMENT = 'Gerência',
  CLEANING = 'Limpeza',
  MAINTENANCE = 'Manutenção',
  ARCHIVE = 'Arquivo Central',
  INTERNSHIP = 'Estágio'
}

export type TransactionType = 'IN' | 'OUT';

export interface Transaction {
  id: string;
  type: TransactionType;
  quantity: number;
  date: string; // ISO String
  note?: string;
  user?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  department: Department;
  quantity: number;
  minThreshold: number;
  unit: string;
  transactions: Transaction[];
  lastUpdated: string;
}

export interface ChartData {
  name: string;
  value: number;
}
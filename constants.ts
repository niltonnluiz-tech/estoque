import { Department, InventoryItem } from './types';

export const DEPARTMENTS = [
  { id: Department.FOOD, icon: 'Utensils', color: 'text-red-500' }, // Alimentação
  { id: Department.ARCHIVE, icon: 'Archive', color: 'text-amber-700' }, // Arquivo Central
  { id: Department.TECH_TEAM, icon: 'Wrench', color: 'text-orange-500' }, // Equipe Técnica
  { id: Department.INTERNSHIP, icon: 'GraduationCap', color: 'text-indigo-500' }, // Estágio
  { id: Department.FINANCE, icon: 'BadgeDollarSign', color: 'text-green-500' }, // Financeiro
  { id: Department.MANAGEMENT, icon: 'Briefcase', color: 'text-purple-500' }, // Gerência
  { id: Department.CLEANING, icon: 'Sparkles', color: 'text-cyan-500' }, // Limpeza
  { id: Department.MAINTENANCE, icon: 'Hammer', color: 'text-slate-500' }, // Manutenção
  { id: Department.PEDAGOGICAL, icon: 'BookOpen', color: 'text-yellow-500' }, // Pedagógico
  { id: Department.HR, icon: 'Users', color: 'text-pink-500' }, // Recursos Humanos
  { id: Department.IT, icon: 'Cpu', color: 'text-blue-500' }, // TI
];

export const INITIAL_ITEMS: InventoryItem[] = [
  {
    id: '1',
    name: 'Papel A4',
    department: Department.ARCHIVE,
    quantity: 50,
    minThreshold: 10,
    unit: 'Resmas',
    transactions: [{
      id: '1_init',
      type: 'IN',
      quantity: 50,
      date: new Date().toISOString(),
      note: 'Estoque Inicial'
    }],
    lastUpdated: new Date().toISOString()
  },
  {
    id: '2',
    name: 'Notebook Dell Latitude',
    department: Department.IT,
    quantity: 5,
    minThreshold: 2,
    unit: 'Unidades',
    transactions: [{
      id: '2_init',
      type: 'IN',
      quantity: 5,
      date: new Date().toISOString(),
      note: 'Estoque Inicial'
    }],
    lastUpdated: new Date().toISOString()
  },
  {
    id: '3',
    name: 'Detergente Neutro',
    department: Department.CLEANING,
    quantity: 12,
    minThreshold: 5,
    unit: 'Litros',
    transactions: [{
      id: '3_init',
      type: 'IN',
      quantity: 12,
      date: new Date().toISOString(),
      note: 'Estoque Inicial'
    }],
    lastUpdated: new Date().toISOString()
  },
  {
    id: '4',
    name: 'Café em Pó',
    department: Department.FOOD,
    quantity: 4,
    minThreshold: 2,
    unit: 'Kg',
    transactions: [{
      id: '4_init',
      type: 'IN',
      quantity: 4,
      date: new Date().toISOString(),
      note: 'Estoque Inicial'
    }],
    lastUpdated: new Date().toISOString()
  }
];
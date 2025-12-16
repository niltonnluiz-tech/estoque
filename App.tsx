import React, { useState, useEffect } from 'react';
import { Department, InventoryItem, Transaction, TransactionType } from './types';
import { INITIAL_ITEMS } from './constants';
import Sidebar from './components/Sidebar';
import Stats from './components/Stats';
import { Menu, Search, Plus, Trash2, ArrowUpCircle, ArrowDownCircle, Info, Sparkles, Filter, SortAsc } from 'lucide-react';
import * as GeminiService from './services/geminiService';

const App: React.FC = () => {
  const [items, setItems] = useState<InventoryItem[]>(() => {
    const saved = localStorage.getItem('omnistock_items');
    return saved ? JSON.parse(saved) : INITIAL_ITEMS;
  });
  
  const [currentDept, setCurrentDept] = useState<Department>(Department.DASHBOARD);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortAsc, setSortAsc] = useState(true);
  
  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isTransModalOpen, setIsTransModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [transactionType, setTransactionType] = useState<TransactionType>('IN');
  
  // AI States
  const [aiSuggestion, setAiSuggestion] = useState<string>('');
  const [loadingAi, setLoadingAi] = useState(false);

  // New Item Form State
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState(0);
  const [newItemUnit, setNewItemUnit] = useState('Unidades');
  const [newItemMin, setNewItemMin] = useState(5);

  // Transaction Form State
  const [transQty, setTransQty] = useState(1);
  const [transDate, setTransDate] = useState(new Date().toISOString().split('T')[0]);
  const [transNote, setTransNote] = useState('');

  useEffect(() => {
    localStorage.setItem('omnistock_items', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    setAiSuggestion(''); // Clear AI suggestion on dept change
  }, [currentDept]);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const newItem: InventoryItem = {
      id: Date.now().toString(),
      name: newItemName,
      department: currentDept as Department,
      quantity: Number(newItemQty),
      unit: newItemUnit,
      minThreshold: Number(newItemMin),
      transactions: [{
        id: Date.now().toString() + '_init',
        type: 'IN',
        quantity: Number(newItemQty),
        date: new Date().toISOString(),
        note: 'Estoque Inicial'
      }],
      lastUpdated: new Date().toISOString()
    };

    setItems([...items, newItem]);
    setIsAddModalOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setNewItemName('');
    setNewItemQty(0);
    setNewItemUnit('Unidades');
    setNewItemMin(5);
  };

  const handleDeleteItem = (id: string) => {
    if (confirm('Tem certeza que deseja excluir este item? Todo o histórico será perdido.')) {
      setItems(items.filter(i => i.id !== id));
    }
  };

  const openTransactionModal = (item: InventoryItem, type: TransactionType) => {
    setSelectedItem(item);
    setTransactionType(type);
    setTransQty(1);
    setTransDate(new Date().toISOString().split('T')[0]);
    setTransNote('');
    setIsTransModalOpen(true);
  };

  const handleTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    const qty = Number(transQty);
    if (transactionType === 'OUT' && selectedItem.quantity < qty) {
      alert('Quantidade insuficiente em estoque!');
      return;
    }

    const newTransaction: Transaction = {
      id: Date.now().toString(),
      type: transactionType,
      quantity: qty,
      date: new Date(transDate).toISOString(),
      note: transNote
    };

    const updatedItems = items.map(item => {
      if (item.id === selectedItem.id) {
        return {
          ...item,
          quantity: transactionType === 'IN' ? item.quantity + qty : item.quantity - qty,
          transactions: [newTransaction, ...item.transactions],
          lastUpdated: new Date().toISOString()
        };
      }
      return item;
    });

    setItems(updatedItems);
    setIsTransModalOpen(false);
  };

  const handleGetAiSuggestions = async () => {
    if (currentDept === Department.DASHBOARD) return;
    setLoadingAi(true);
    const suggestions = await GeminiService.suggestItemsForDepartment(currentDept);
    if (suggestions.length > 0) {
      setAiSuggestion(`Sugestões para ${currentDept}: ${suggestions.join(', ')}`);
    } else {
        setAiSuggestion('Não foi possível obter sugestões no momento.');
    }
    setLoadingAi(false);
  };

    const handleAnalyzeStock = async () => {
        if (currentDept === Department.DASHBOARD) return;
        setLoadingAi(true);
        const deptItems = items.filter(i => i.department === currentDept);
        const analysis = await GeminiService.analyzeStockStatus(deptItems, currentDept);
        setAiSuggestion(analysis);
        setLoadingAi(false);
    }


  // Filter and Sort Logic
  const filteredItems = items
    .filter(i => 
      (currentDept === Department.DASHBOARD || i.department === currentDept) &&
      i.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => {
      if (sortAsc) return a.name.localeCompare(b.name);
      return b.name.localeCompare(a.name);
    });

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar 
        currentDepartment={currentDept} 
        onSelectDepartment={(dept) => {
            setCurrentDept(dept);
            setIsSidebarOpen(false);
        }}
        isOpen={isSidebarOpen}
        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Header */}
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm z-10">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="md:hidden text-slate-500 hover:text-blue-600">
              <Menu size={24} />
            </button>
            <h2 className="text-xl font-bold text-slate-800">{currentDept}</h2>
          </div>
          <div className="flex items-center gap-2">
              <div className="relative hidden md:block">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Buscar itens..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm focus:ring-2 focus:ring-blue-500 w-64 outline-none"
                  />
              </div>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 overflow-auto p-6">
          {currentDept === Department.DASHBOARD ? (
            <Stats items={items} />
          ) : (
            <div className="space-y-6">
              
              {/* Toolbar */}
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex gap-2">
                    <button 
                        onClick={() => setIsAddModalOpen(true)}
                        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm"
                    >
                        <Plus size={18} />
                        Adicionar Item
                    </button>
                    <button 
                        onClick={() => setSortAsc(!sortAsc)}
                        className="flex items-center gap-2 bg-white border border-slate-300 text-slate-700 px-4 py-2 rounded-lg font-medium hover:bg-slate-50 transition-colors"
                    >
                        <SortAsc size={18} className={!sortAsc ? "transform rotate-180" : ""} />
                        Classificar {sortAsc ? '(A-Z)' : '(Z-A)'}
                    </button>
                </div>

                <div className="flex gap-2">
                    <button 
                        onClick={handleAnalyzeStock}
                        disabled={loadingAi}
                        className="flex items-center gap-2 text-purple-600 bg-purple-50 hover:bg-purple-100 px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-purple-100"
                    >
                        <Sparkles size={16} />
                        {loadingAi ? 'Analisando...' : 'Analisar Estoque (IA)'}
                    </button>
                    <button 
                        onClick={handleGetAiSuggestions}
                        disabled={loadingAi}
                        className="hidden md:flex items-center gap-2 text-slate-600 bg-slate-50 hover:bg-slate-100 px-4 py-2 rounded-lg text-sm font-medium transition-colors border border-slate-200"
                    >
                        <Sparkles size={16} />
                        Sugestões de Itens
                    </button>
                </div>
              </div>
              
              {/* AI Suggestion Box */}
              {aiSuggestion && (
                  <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100 p-4 rounded-lg flex gap-3 text-sm text-slate-700 animate-fade-in">
                      <Sparkles className="text-purple-500 shrink-0 mt-0.5" size={18} />
                      <p>{aiSuggestion}</p>
                      <button onClick={() => setAiSuggestion('')} className="ml-auto text-slate-400 hover:text-slate-600">
                          <Trash2 size={14} />
                      </button>
                  </div>
              )}

              {/* Inventory Table */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                        <tr>
                        <th className="px-6 py-4">Item</th>
                        <th className="px-6 py-4 text-center" title="Total Entradas">Quantidade</th>
                        <th className="px-6 py-4 text-center">Unidade</th>
                        <th className="px-6 py-4 text-center text-blue-600">Saldo</th>
                        <th className="px-6 py-4 text-center">Status</th>
                        <th className="px-6 py-4 text-right">Ações</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {filteredItems.length === 0 ? (
                            <tr>
                                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                                    Nenhum item encontrado neste departamento.
                                </td>
                            </tr>
                        ) : (
                            filteredItems.map(item => {
                              // Calculate Total Outs and derive Total Ins for display consistency
                              // Total In = Current Balance (Saldo) + Total Out
                              const totalOut = item.transactions
                                  .filter(t => t.type === 'OUT')
                                  .reduce((acc, t) => acc + t.quantity, 0);
                              const totalIn = item.quantity + totalOut;

                              return (
                                <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className="font-medium text-slate-800">{item.name}</div>
                                        <div className="text-xs text-slate-400">Última mod: {new Date(item.lastUpdated).toLocaleDateString()}</div>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className="text-slate-500 font-medium">{totalIn}</span>
                                    </td>
                                    <td className="px-6 py-4 text-center text-slate-500 text-sm">
                                        {item.unit}
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        <span className="font-bold text-lg text-blue-600">{item.quantity}</span>
                                    </td>
                                    <td className="px-6 py-4 text-center">
                                        {item.quantity <= item.minThreshold ? (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                                                Baixo Estoque
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                                                Normal
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">
                                            <button 
                                                title="Entrada"
                                                onClick={() => openTransactionModal(item, 'IN')}
                                                className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                                            >
                                                <ArrowUpCircle size={20} />
                                            </button>
                                            <button 
                                                title="Saída"
                                                onClick={() => openTransactionModal(item, 'OUT')}
                                                className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                                            >
                                                <ArrowDownCircle size={20} />
                                            </button>
                                            <button 
                                                title="Histórico"
                                                onClick={() => { setSelectedItem(item); setIsHistoryModalOpen(true); }}
                                                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                            >
                                                <Info size={20} />
                                            </button>
                                            <button 
                                                title="Excluir"
                                                onClick={() => handleDeleteItem(item.id)}
                                                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                            >
                                                <Trash2 size={20} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                              );
                            })
                        )}
                    </tbody>
                    </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Add Item Modal */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100">
                <h3 className="text-lg font-bold text-slate-800">Novo Item em {currentDept}</h3>
            </div>
            <form onSubmit={handleAddItem} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Nome do Item</label>
                <input required type="text" value={newItemName} onChange={e => setNewItemName(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Ex: Caneta Azul" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Qtd Inicial</label>
                    <input required type="number" min="0" value={newItemQty} onChange={e => setNewItemQty(Number(e.target.value))} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Unidade</label>
                    <input required type="text" value={newItemUnit} onChange={e => setNewItemUnit(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Ex: Cx, Un, Kg" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Alerta Mínimo</label>
                <input required type="number" min="0" value={newItemMin} onChange={e => setNewItemMin(Number(e.target.value))} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                <p className="text-xs text-slate-500 mt-1">O sistema avisará quando o estoque estiver abaixo deste valor.</p>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium">Adicionar Item</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transaction Modal (In/Out) */}
      {isTransModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className={`p-6 border-b ${transactionType === 'IN' ? 'bg-green-50 border-green-100' : 'bg-orange-50 border-orange-100'}`}>
                <h3 className={`text-lg font-bold ${transactionType === 'IN' ? 'text-green-800' : 'text-orange-800'}`}>
                    {transactionType === 'IN' ? 'Entrada de Estoque' : 'Saída de Estoque'}
                </h3>
                <p className="text-sm opacity-80 text-slate-600 mt-1">{selectedItem.name}</p>
            </div>
            <form onSubmit={handleTransaction} className="p-6 space-y-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Quantidade</label>
                    <input autoFocus required type="number" min="1" value={transQty} onChange={e => setTransQty(Number(e.target.value))} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-lg font-semibold" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Data</label>
                    <input required type="date" value={transDate} onChange={e => setTransDate(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Observação / Responsável</label>
                    <input type="text" value={transNote} onChange={e => setTransNote(e.target.value)} className="w-full p-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Opcional" />
                </div>
                <div className="flex justify-end gap-3 mt-6">
                    <button type="button" onClick={() => setIsTransModalOpen(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
                    <button type="submit" className={`px-4 py-2 text-white rounded-lg font-medium ${transactionType === 'IN' ? 'bg-green-600 hover:bg-green-700' : 'bg-orange-600 hover:bg-orange-700'}`}>
                        Confirmar
                    </button>
                </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {isHistoryModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[80vh]">
                <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                    <div>
                        <h3 className="text-lg font-bold text-slate-800">Histórico de Movimentações</h3>
                        <p className="text-sm text-slate-500">{selectedItem.name}</p>
                    </div>
                    <button onClick={() => setIsHistoryModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <Trash2 size={0} className="w-6 h-6"><path d="M18 6L6 18M6 6l12 12" /></Trash2> 
                        <span className="text-2xl">&times;</span>
                    </button>
                </div>
                <div className="flex-1 overflow-auto p-0">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 sticky top-0">
                            <tr>
                                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Data</th>
                                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Tipo</th>
                                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase text-right">Qtd</th>
                                <th className="px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Obs</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {selectedItem.transactions.length === 0 ? (
                                <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-400">Sem histórico disponível.</td></tr>
                            ) : (
                                selectedItem.transactions.map((t) => (
                                    <tr key={t.id}>
                                        <td className="px-6 py-3 text-sm text-slate-600">{new Date(t.date).toLocaleDateString()}</td>
                                        <td className="px-6 py-3">
                                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${t.type === 'IN' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                                {t.type === 'IN' ? 'ENTRADA' : 'SAÍDA'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-3 text-sm font-bold text-slate-700 text-right">{t.quantity}</td>
                                        <td className="px-6 py-3 text-sm text-slate-500 italic truncate max-w-xs">{t.note || '-'}</td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
      )}

    </div>
  );
};

export default App;
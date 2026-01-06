
import React, { useState, useEffect } from 'react';
import { Department, InventoryItem, Transaction, TransactionType } from './types';
import { INITIAL_ITEMS } from './constants';
import Sidebar from './components/Sidebar';
import Stats from './components/Stats';
import { Menu, Search, Plus, Trash2, ArrowUpCircle, ArrowDownCircle, Info, Sparkles, SortAsc, RefreshCw, AlertCircle } from 'lucide-react';
import * as GeminiService from './services/geminiService';
import * as SupabaseService from './services/supabaseService';

const App: React.FC = () => {
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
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

  // Form States
  const [newItemName, setNewItemName] = useState('');
  const [newItemQty, setNewItemQty] = useState(0);
  const [newItemUnit, setNewItemUnit] = useState('Unidades');
  const [newItemMin, setNewItemMin] = useState(5);
  const [transQty, setTransQty] = useState(1);
  const [transDate, setTransDate] = useState(new Date().toISOString().split('T')[0]);
  const [transNote, setTransNote] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    setHasError(false);
    try {
      const data = await SupabaseService.fetchItems();
      if (data.length === 0) {
        // Se o banco estiver vazio, não fazemos nada ou poderíamos sugerir popular com iniciais
        setItems([]);
      } else {
        setItems(data);
      }
    } catch (err) {
      setHasError(true);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    const newItem: InventoryItem = {
      id: crypto.randomUUID(), // Usando UUID real
      name: newItemName,
      department: currentDept as Department,
      quantity: Number(newItemQty),
      unit: newItemUnit,
      minThreshold: Number(newItemMin),
      transactions: [{
        id: crypto.randomUUID(),
        type: 'IN',
        quantity: Number(newItemQty),
        date: new Date().toISOString(),
        note: 'Estoque Inicial'
      }],
      lastUpdated: new Date().toISOString()
    };

    const success = await SupabaseService.saveItem(newItem);
    if (success) {
      setItems(prev => [...prev, newItem]);
      setIsAddModalOpen(false);
      resetForm();
    } else {
      alert('Falha ao conectar com o Supabase. Verifique se a tabela foi criada corretamente.');
    }
  };

  const resetForm = () => {
    setNewItemName('');
    setNewItemQty(0);
    setNewItemUnit('Unidades');
    setNewItemMin(5);
  };

  const handleDeleteItem = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este item permanentemente do banco de dados?')) {
      const success = await SupabaseService.deleteItem(id);
      if (success) {
        setItems(prev => prev.filter(i => i.id !== id));
      } else {
        alert('Erro ao deletar item do servidor.');
      }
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

  const handleTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;

    const qty = Number(transQty);
    if (transactionType === 'OUT' && selectedItem.quantity < qty) {
      alert('Quantidade insuficiente em estoque!');
      return;
    }

    const newTransaction: Transaction = {
      id: crypto.randomUUID(),
      type: transactionType,
      quantity: qty,
      date: new Date(transDate).toISOString(),
      note: transNote
    };

    const updatedItem = {
      ...selectedItem,
      quantity: transactionType === 'IN' ? selectedItem.quantity + qty : selectedItem.quantity - qty,
      transactions: [newTransaction, ...selectedItem.transactions],
      lastUpdated: new Date().toISOString()
    };

    const success = await SupabaseService.saveItem(updatedItem);
    if (success) {
      setItems(prev => prev.map(item => item.id === selectedItem.id ? updatedItem : item));
      setIsTransModalOpen(false);
    } else {
      alert('Erro ao registrar movimentação no banco de dados.');
    }
  };

  const handleGetAiSuggestions = async () => {
    if (currentDept === Department.DASHBOARD) return;
    setLoadingAi(true);
    const suggestions = await GeminiService.suggestItemsForDepartment(currentDept);
    setAiSuggestion(suggestions.length > 0 ? `Sugestões da IA: ${suggestions.join(', ')}` : 'Sem sugestões no momento.');
    setLoadingAi(false);
  };

  const handleAnalyzeStock = async () => {
    if (currentDept === Department.DASHBOARD) return;
    setLoadingAi(true);
    const deptItems = items.filter(i => i.department === currentDept);
    const analysis = await GeminiService.analyzeStockStatus(deptItems, currentDept);
    setAiSuggestion(analysis);
    setLoadingAi(false);
  };

  const filteredItems = items
    .filter(i => 
      (currentDept === Department.DASHBOARD || i.department === currentDept) &&
      i.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
    .sort((a, b) => sortAsc ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name));

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden text-slate-900">
      <Sidebar 
        currentDepartment={currentDept} 
        onSelectDepartment={(dept) => { setCurrentDept(dept); setIsSidebarOpen(false); }}
        isOpen={isSidebarOpen}
        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        items={items}
      />

      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-sm z-10">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsSidebarOpen(true)} className="md:hidden text-slate-500 hover:text-blue-600 transition-colors">
              <Menu size={24} />
            </button>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-3">
              {currentDept}
              {isLoading && <RefreshCw className="animate-spin text-blue-500" size={18} />}
            </h2>
          </div>
          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar itens no banco..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 bg-slate-100 border-none rounded-full text-sm w-64 outline-none focus:ring-2 focus:ring-blue-500 transition-all"
            />
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6">
          {hasError && (
            <div className="mb-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl flex items-center gap-3">
              <AlertCircle size={20} />
              <p>Erro ao conectar com o Supabase. Verifique sua conexão ou as configurações do banco.</p>
              <button onClick={loadData} className="ml-auto underline font-medium">Tentar novamente</button>
            </div>
          )}

          {currentDept === Department.DASHBOARD ? (
            <Stats items={items} />
          ) : (
            <div className="space-y-6 animate-fade-in">
              <div className="flex flex-col md:flex-row justify-between gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex gap-2">
                  <button onClick={() => setIsAddModalOpen(true)} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition-all hover:scale-[1.02]">
                    <Plus size={18} /> Novo Item
                  </button>
                  <button onClick={() => setSortAsc(!sortAsc)} className="flex items-center gap-2 bg-white border border-slate-300 px-4 py-2 rounded-lg font-medium hover:bg-slate-50 transition-colors">
                    <SortAsc size={18} className={!sortAsc ? "rotate-180" : ""} /> {sortAsc ? 'A-Z' : 'Z-A'}
                  </button>
                </div>
                <div className="flex gap-2">
                  <button onClick={handleAnalyzeStock} disabled={loadingAi || isLoading} className="flex items-center gap-2 text-purple-600 bg-purple-50 hover:bg-purple-100 px-4 py-2 rounded-lg text-sm font-medium border border-purple-100 transition-colors disabled:opacity-50">
                    <Sparkles size={16} /> {loadingAi ? 'Analisando...' : 'Análise IA'}
                  </button>
                  <button onClick={loadData} disabled={isLoading} className="flex items-center gap-2 text-slate-600 bg-slate-50 hover:bg-slate-100 px-4 py-2 rounded-lg text-sm font-medium border border-slate-200 transition-colors disabled:opacity-50">
                    <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} /> Sincronizar
                  </button>
                </div>
              </div>

              {aiSuggestion && (
                <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100 p-4 rounded-lg flex gap-3 text-sm text-slate-700 animate-slide-in">
                  <Sparkles className="text-purple-500 shrink-0 mt-0.5" size={18} />
                  <p className="flex-1">{aiSuggestion}</p>
                  <button onClick={() => setAiSuggestion('')} className="text-slate-400 hover:text-slate-600"><Trash2 size={14} /></button>
                </div>
              )}

              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-500 text-xs uppercase font-semibold">
                      <tr>
                        <th className="px-6 py-4">Item / ID</th>
                        <th className="px-6 py-4 text-center">Unidade</th>
                        <th className="px-6 py-4 text-center text-blue-600">Saldo Atual</th>
                        <th className="px-6 py-4 text-center">Status</th>
                        <th className="px-6 py-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {isLoading && items.length === 0 ? (
                        <tr><td colSpan={5} className="px-6 py-12 text-center text-slate-400">Consultando Supabase...</td></tr>
                      ) : filteredItems.length === 0 ? (
                        <tr><td colSpan={5} className="px-6 py-12 text-center text-slate-400">Nenhum item encontrado para este departamento.</td></tr>
                      ) : (
                        filteredItems.map(item => (
                          <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-800">{item.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono uppercase">{item.id.split('-')[0]}... | Mod: {new Date(item.lastUpdated).toLocaleDateString()}</div>
                            </td>
                            <td className="px-6 py-4 text-center text-slate-500 text-sm font-medium">{item.unit}</td>
                            <td className="px-6 py-4 text-center font-black text-xl text-blue-600">{item.quantity}</td>
                            <td className="px-6 py-4 text-center">
                              <span className={`inline-flex px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${item.quantity <= item.minThreshold ? 'bg-red-100 text-red-800 border border-red-200' : 'bg-green-100 text-green-800 border border-green-200'}`}>
                                {item.quantity <= item.minThreshold ? 'Reabastecer' : 'Em Estoque'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                                <button type="button" title="Entrada" onClick={() => openTransactionModal(item, 'IN')} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"><ArrowUpCircle size={22} /></button>
                                <button type="button" title="Saída" onClick={() => openTransactionModal(item, 'OUT')} className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"><ArrowDownCircle size={22} /></button>
                                <button type="button" title="Histórico" onClick={() => { setSelectedItem(item); setIsHistoryModalOpen(true); }} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Info size={22} /></button>
                                <button type="button" title="Excluir" onClick={() => handleDeleteItem(item.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={22} /></button>
                              </div>
                            </td>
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
      </main>

      {/* Modais idênticos aos anteriores porém com IDs UUID e labels de Banco de Dados */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden scale-in-center">
            <div className="p-6 border-b border-slate-100 bg-blue-50">
              <h3 className="text-lg font-bold text-blue-900">Novo Item no Banco de Dados</h3>
              <p className="text-xs text-blue-700">Departamento: {currentDept}</p>
            </div>
            <form onSubmit={handleAddItem} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Nome do Produto</label>
                <input required type="text" value={newItemName} onChange={e => setNewItemName(e.target.value)} className="w-full mt-1 p-2.5 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 transition-all" placeholder="Ex: Cadeira Ergonômica" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Quantidade</label>
                  <input required type="number" min="0" value={newItemQty} onChange={e => setNewItemQty(Number(e.target.value))} className="w-full mt-1 p-2.5 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase">Unid. Medida</label>
                  <input required type="text" value={newItemUnit} onChange={e => setNewItemUnit(e.target.value)} className="w-full mt-1 p-2.5 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" placeholder="Ex: Un, Cx" />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Estoque de Segurança (Alerta)</label>
                <input required type="number" min="0" value={newItemMin} onChange={e => setNewItemMin(Number(e.target.value))} className="w-full mt-1 p-2.5 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium">Cancelar</button>
                <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-bold shadow-lg shadow-blue-200 transition-all active:scale-95">Salvar na Nuvem</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Transaction Modal */}
      {isTransModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden scale-in-center">
            <div className={`p-6 border-b ${transactionType === 'IN' ? 'bg-green-50 border-green-100' : 'bg-orange-50 border-orange-100'}`}>
              <h3 className={`text-lg font-bold ${transactionType === 'IN' ? 'text-green-800' : 'text-orange-800'}`}>{transactionType === 'IN' ? 'Entrada' : 'Saída'} de Material</h3>
              <p className="text-xs font-bold opacity-70 uppercase tracking-tighter">{selectedItem.name}</p>
            </div>
            <form onSubmit={handleTransaction} className="p-6 space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Quantidade da Operação</label>
                <input autoFocus required type="number" min="1" value={transQty} onChange={e => setTransQty(Number(e.target.value))} className="w-full mt-1 p-3 border border-slate-200 rounded-xl text-2xl font-black outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Data do Registro</label>
                <input required type="date" value={transDate} onChange={e => setTransDate(e.target.value)} className="w-full mt-1 p-2.5 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 uppercase">Responsável / Motivo</label>
                <input type="text" value={transNote} onChange={e => setTransNote(e.target.value)} className="w-full mt-1 p-2.5 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" placeholder="Opcional" />
              </div>
              <div className="flex justify-end gap-3 pt-4">
                <button type="button" onClick={() => setIsTransModalOpen(false)} className="px-5 py-2 text-slate-600 hover:bg-slate-100 rounded-xl font-medium">Sair</button>
                <button type="submit" className={`px-5 py-2 text-white rounded-xl font-bold shadow-lg transition-all active:scale-95 ${transactionType === 'IN' ? 'bg-green-600 hover:bg-green-700 shadow-green-100' : 'bg-orange-600 hover:bg-orange-700 shadow-orange-100'}`}>Atualizar Banco</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* History Modal */}
      {isHistoryModalOpen && selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh] scale-in-center">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <div>
                <h3 className="text-lg font-bold text-slate-800">Histórico de Transações</h3>
                <p className="text-xs font-mono text-slate-500 uppercase">{selectedItem.name} ({selectedItem.id})</p>
              </div>
              <button onClick={() => setIsHistoryModalOpen(false)} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-200 text-slate-400 hover:text-slate-600 transition-colors text-2xl">&times;</button>
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-100 sticky top-0">
                  <tr>
                    <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Data</th>
                    <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Operação</th>
                    <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest text-right">Qtd</th>
                    <th className="px-6 py-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">Obs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {selectedItem.transactions.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50">
                      <td className="px-6 py-3 text-sm text-slate-600 font-medium">{new Date(t.date).toLocaleString('pt-BR')}</td>
                      <td className="px-6 py-3">
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded border ${t.type === 'IN' ? 'bg-green-50 text-green-700 border-green-200' : 'bg-orange-50 text-orange-700 border-orange-200'}`}>
                          {t.type === 'IN' ? 'ENTRADA' : 'SAÍDA'}
                        </span>
                      </td>
                      <td className={`px-6 py-3 text-sm font-black text-right ${t.type === 'IN' ? 'text-green-600' : 'text-orange-600'}`}>
                        {t.type === 'IN' ? '+' : '-'}{t.quantity}
                      </td>
                      <td className="px-6 py-3 text-sm text-slate-500 italic truncate max-w-[200px]">{t.note || '—'}</td>
                    </tr>
                  ))}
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
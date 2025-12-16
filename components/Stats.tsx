import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { InventoryItem, Department } from '../types';

interface StatsProps {
  items: InventoryItem[];
}

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d', '#ffc658', '#8dd1e1', '#a4de6c', '#d0ed57'];

const Stats: React.FC<StatsProps> = ({ items }) => {
  // Calculate total items per department
  const deptData = Object.values(Department)
    .filter(d => d !== Department.DASHBOARD)
    .map(dept => {
      const count = items.filter(i => i.department === dept).reduce((acc, curr) => acc + curr.quantity, 0);
      return { name: dept, value: count };
    })
    .filter(d => d.value > 0);

  // Calculate recent movement volume (transactions)
  const recentTransactions = items.reduce((acc, item) => {
      return acc + item.transactions.length;
  }, 0);

  // Items running low
  const lowStockItems = items.filter(i => i.quantity <= i.minThreshold);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <h3 className="text-slate-500 text-sm font-medium">Total de Itens em Estoque</h3>
            <p className="text-3xl font-bold text-slate-800 mt-2">
                {items.reduce((acc, i) => acc + i.quantity, 0)}
            </p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <h3 className="text-slate-500 text-sm font-medium">Itens com Estoque Baixo</h3>
            <p className={`text-3xl font-bold mt-2 ${lowStockItems.length > 0 ? 'text-red-500' : 'text-green-500'}`}>
                {lowStockItems.length}
            </p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <h3 className="text-slate-500 text-sm font-medium">Movimentações Totais</h3>
            <p className="text-3xl font-bold text-blue-500 mt-2">
                {recentTransactions}
            </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-96">
            <h3 className="text-lg font-semibold text-slate-800 mb-6">Distribuição por Departamento</h3>
            <ResponsiveContainer width="100%" height="85%">
                <BarChart data={deptData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" hide />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="value" name="Quantidade" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
            </ResponsiveContainer>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-96">
            <h3 className="text-lg font-semibold text-slate-800 mb-6">Proporção do Estoque</h3>
            <ResponsiveContainer width="100%" height="85%">
                <PieChart>
                    <Pie
                        data={deptData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={100}
                        fill="#8884d8"
                        paddingAngle={5}
                        dataKey="value"
                    >
                        {deptData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                    </Pie>
                    <Tooltip />
                </PieChart>
            </ResponsiveContainer>
        </div>
      </div>
      
      {lowStockItems.length > 0 && (
          <div className="bg-red-50 border border-red-100 rounded-xl p-6">
              <h3 className="text-red-800 font-semibold mb-3">Alertas de Reposição</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {lowStockItems.map(item => (
                      <div key={item.id} className="bg-white p-4 rounded-lg shadow-sm border border-red-100 flex justify-between items-center">
                          <div>
                              <p className="font-medium text-slate-800">{item.name}</p>
                              <p className="text-xs text-slate-500">{item.department}</p>
                          </div>
                          <div className="text-right">
                              <span className="block text-red-600 font-bold">{item.quantity} {item.unit}</span>
                              <span className="text-xs text-red-400">Min: {item.minThreshold}</span>
                          </div>
                      </div>
                  ))}
              </div>
          </div>
      )}
    </div>
  );
};

export default Stats;
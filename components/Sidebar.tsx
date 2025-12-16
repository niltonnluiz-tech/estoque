import React from 'react';
import { Department } from '../types';
import { DEPARTMENTS } from '../constants';
import * as Icons from 'lucide-react';

interface SidebarProps {
  currentDepartment: Department;
  onSelectDepartment: (dept: Department) => void;
  isOpen: boolean;
  toggleSidebar: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentDepartment, onSelectDepartment, isOpen, toggleSidebar }) => {
  
  return (
    <aside 
      className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transition-transform duration-300 transform ${
        isOpen ? 'translate-x-0' : '-translate-x-full'
      } md:relative md:translate-x-0 flex flex-col`}
    >
      <div className="p-6 border-b border-slate-700 flex justify-between items-center">
        <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-emerald-400">
          OmniStock
        </h1>
        <button onClick={toggleSidebar} className="md:hidden text-slate-400 hover:text-white">
          <Icons.X size={24} />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto py-4">
        <button
          onClick={() => onSelectDepartment(Department.DASHBOARD)}
          className={`w-full flex items-center gap-3 px-6 py-3 transition-colors ${
            currentDepartment === Department.DASHBOARD
              ? 'bg-blue-600 text-white'
              : 'text-slate-300 hover:bg-slate-800'
          }`}
        >
          <Icons.LayoutDashboard size={20} />
          <span className="font-medium">Visão Geral</span>
        </button>

        <div className="mt-6 px-6 mb-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Departamentos</p>
        </div>

        {DEPARTMENTS.map((dept) => {
          // Dynamic Icon rendering
          const IconComponent = (Icons as any)[dept.icon] || Icons.Box;

          return (
            <button
              key={dept.id}
              onClick={() => onSelectDepartment(dept.id)}
              className={`w-full flex items-center gap-3 px-6 py-3 transition-colors ${
                currentDepartment === dept.id
                  ? 'bg-slate-800 text-white border-r-4 border-blue-500'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <IconComponent size={18} className={currentDepartment === dept.id ? 'text-blue-400' : ''} />
              <span className="text-sm">{dept.id}</span>
            </button>
          );
        })}
      </nav>
      
      <div className="p-4 border-t border-slate-800">
        <div className="flex items-center gap-3 text-slate-400 text-sm">
            <Icons.ShieldCheck size={16} />
            <span>Admin Logado</span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
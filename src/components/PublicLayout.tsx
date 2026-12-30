import { Outlet } from 'react-router-dom';
import { PublicHeader } from './public/PublicHeader';
import { PublicFooter } from './public/PublicFooter';

export function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#090507] text-white selection:bg-rose-600 selection:text-white">
      <PublicHeader />
      <main className="flex-1">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}

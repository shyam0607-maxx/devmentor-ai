import { ReactNode } from 'react';
import { Brand } from './Site';

export function AuthFrame({ title, lede, children }: { title: string; lede: string; children: ReactNode }) {
  return (
    <main className="min-h-screen grid place-items-center px-5 py-12">
      <div className="w-full max-w-md">
        <div className="mb-10 text-center"><Brand /></div>
        <div className="panel !p-8">
          <h1 className="text-3xl mb-2">{title}</h1>
          <p className="mb-7 text-muted">{lede}</p>
          {children}
        </div>
      </div>
    </main>
  );
}

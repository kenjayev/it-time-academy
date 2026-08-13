import { Toaster } from 'sonner';
import './globals.css';

export const metadata = {
  title: 'IT Time Academy ERP',
  description: 'Filiallar, xodimlar, KPI va oyliklarni yagona tizimda boshqarish.',
};
export default function RootLayout({ children }) {
  return (
    <html lang="uz">
      <body>
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}

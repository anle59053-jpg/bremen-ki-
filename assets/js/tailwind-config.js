/* Gemeinsame Tailwind-Konfiguration (CDN-Modus) – wird von allen Seiten geladen. */
tailwind.config = {
  theme: {
    extend: {
      colors: {
        ink: { 950: '#0B1120', 900: '#0F172A', 800: '#1E293B' },
        emerald: { 400: '#34D399', 500: '#10B981', 600: '#059669' },
        electric: { 400: '#60A5FA', 500: '#3B82F6', 600: '#2563EB' }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif']
      },
      maxWidth: { '8xl': '88rem' }
    }
  }
};

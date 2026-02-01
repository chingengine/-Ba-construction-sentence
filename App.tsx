import React from 'react';
import { Quiz } from './components/Quiz';

const App: React.FC = () => {
  return (
    <div className="min-h-screen w-full bg-stone-50 py-8 px-4 md:py-12 relative">
      {/* Decorative Background Elements */}
      <div className="absolute top-0 left-0 w-32 h-32 md:w-64 md:h-64 bg-red-100 rounded-br-full opacity-50 -z-10"></div>
      <div className="absolute top-0 right-0 w-24 h-24 md:w-48 md:h-48 bg-amber-100 rounded-bl-full opacity-50 -z-10"></div>

      <header className="max-w-4xl mx-auto text-center mb-10">
        <div className="inline-block bg-red-100 text-red-800 px-4 py-1 rounded-full text-xs font-bold tracking-widest uppercase mb-4">
          Three-One Grammar Lab
        </div>
        <h1 className="text-3xl md:text-5xl font-bold text-red-700 mb-3 tracking-tight">
          把字句·除夕大清扫 接福过大年
        </h1>
        <p className="text-stone-600 text-lg">
          Ba-Sentence: New Year's Eve Cleaning Lab
        </p>
      </header>

      <main>
        <Quiz />
      </main>

      <footer className="max-w-4xl mx-auto text-center mt-12 text-stone-400 text-sm">
        <p>Powered by Google Gemini • Context: Spring Festival</p>
      </footer>
    </div>
  );
};

export default App;
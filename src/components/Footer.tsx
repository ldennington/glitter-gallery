export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-100 mt-auto dark:bg-slate-950 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="text-center md:text-left">
            <p className="text-slate-700/80 font-semibold tracking-tight dark:text-slate-300">
              Glitter Gallery
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Spreading sparkle, one jar at a time.
            </p>
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400">
            © {new Date().getFullYear()} Glitter Gallery. All rights reserved.
          </div>
        </div>
      </div>
    </footer>
  );
}

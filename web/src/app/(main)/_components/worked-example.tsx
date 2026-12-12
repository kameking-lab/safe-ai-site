type WorkedExampleProps = {
  title: string;
  example: string;
  question: string;
  answer: string;
};

export function WorkedExample({ title, example, question, answer }: WorkedExampleProps) {
  return (
    <section className="mx-auto my-6 max-w-3xl rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-slate-900 dark:border-emerald-800 dark:bg-slate-900 dark:text-slate-100 sm:p-6">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 text-sm leading-7">{example}</p>
      <details className="mt-3 border-t border-emerald-200 dark:border-emerald-800">
        <summary className="min-h-11 cursor-pointer py-3 text-sm font-bold">{question}</summary>
        <p className="text-sm leading-7">{answer}</p>
      </details>
    </section>
  );
}

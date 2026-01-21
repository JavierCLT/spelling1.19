import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-4">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-6xl font-bold text-primary">
            Spelling Tutor
          </h1>
          <p className="text-2xl text-gray-600">
            Learn to spell with sounds and patterns!
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mt-12">
          <Link href="/practice">
            <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow cursor-pointer border-4 border-transparent hover:border-primary">
              <div className="text-6xl mb-4 text-center">📚</div>
              <h2 className="text-3xl font-bold text-primary mb-3 text-center">
                Practice Mode
              </h2>
              <p className="text-gray-600 text-center text-lg">
                Learn new words step by step with guided practice
              </p>
            </div>
          </Link>

          <Link href="/story">
            <div className="bg-white p-8 rounded-2xl shadow-lg hover:shadow-xl transition-shadow cursor-pointer border-4 border-transparent hover:border-secondary">
              <div className="text-6xl mb-4 text-center">✍️</div>
              <h2 className="text-3xl font-bold text-secondary mb-3 text-center">
                Story Mode
              </h2>
              <p className="text-gray-600 text-center text-lg">
                Write your own story and get helpful feedback
              </p>
            </div>
          </Link>
        </div>

        <div className="flex justify-center mt-8">
          <Link href="/parent">
            <button className="px-6 py-3 text-gray-600 hover:text-primary transition-colors">
              Parent/Teacher View →
            </button>
          </Link>
        </div>
      </div>
    </main>
  );
}

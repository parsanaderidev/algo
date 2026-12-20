import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { AlgoWorkspace } from "@/components/algo/AlgoWorkspace";

export default function HomePage() {
  return (
    <>
      <Header />

      <main className="flex flex-1 flex-col items-center px-4 py-10 sm:px-6 sm:py-12">
        <AlgoWorkspace />
      </main>

      <Footer />
    </>
  );
}

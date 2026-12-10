import Hero from "../components/Hero.tsx";
import Thesis from "../components/Thesis.tsx";
import Programs from "../components/Programs.tsx";
import Process from "../components/Process.tsx";
import Team from "../components/Team.tsx";
import About from "../components/About.tsx";

export default function Home() {
  return (
    <>
      <Hero />
      <Thesis />
      <Programs />
      <Process />
      <Team />
      <About />
    </>
  );
}

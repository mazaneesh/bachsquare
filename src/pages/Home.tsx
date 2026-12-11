import Hero from "../components/Hero.tsx";
import FiguresBand from "../components/FiguresBand.tsx";
import Thesis from "../components/Thesis.tsx";
import Programs from "../components/Programs.tsx";
import Process from "../components/Process.tsx";
import WritingTeaser from "../components/WritingTeaser.tsx";
import Team from "../components/Team.tsx";
import Voices from "../components/Voices.tsx";
import Questions from "../components/Questions.tsx";
import About from "../components/About.tsx";

export default function Home() {
  return (
    <>
      <Hero>
        <FiguresBand />
      </Hero>
      <Thesis />
      <Programs />
      <Process />
      <WritingTeaser />
      <Team />
      <Voices />
      <Questions />
      <About />
    </>
  );
}

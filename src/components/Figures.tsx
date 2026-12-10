const figure = /(\$?\d[\d,.]*\d|\$?\d)/g;

/** Wraps dollar amounts and numbers in tabular figures so the rest of the text keeps its normal spacing. */
export default function Figures({ text }: { text: string }) {
  const parts = text.split(figure);
  return (
    <>
      {parts.map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="tabular">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}

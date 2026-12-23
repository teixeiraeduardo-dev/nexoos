import './loader-phrase.css';

/** Textos da abertura. O aplicativo Windows mostra os mesmos em desktop/src/splash.html, enquanto o servidor local inicia. */
export const loaderText = {
  phrase: ['Construa qualquer', 'coisa com'],
  words: ['praticidade', 'organização', 'velocidade', 'NexoOS'],
  note: 'Carregando a sua experiência',
} as const;

/** Frase fixa com a última palavra girando. `continued` começa na troca para a última, de onde a janela do Windows parou. */
export function LoaderPhrase({ continued = false }: { continued?: boolean }) {
  const { phrase: [first, second], words, note } = loaderText;
  return (
    <div className="loader-phrase" data-continued={continued}>
      <p className="loader-phrase-text">
        <span className="sr-only">{first} {second} {words.slice(0, -1).join(', ')} e {words.at(-1)}.</span>
        <span aria-hidden="true">
          <span>{first}</span> <span>{second} <span className="loader-phrase-words">{words.map(word => <span key={word}>{word}</span>)}</span></span>
        </span>
      </p>
      <p className="loader-phrase-note">{note}</p>
    </div>
  );
}

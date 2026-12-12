import { levels, questions } from '../src/questions.ts';

// Exporta os mesmos dados usados pelo quiz, sem manter uma segunda cópia.
process.stdout.write(JSON.stringify({ levels, questions }, null, 2) + '\n');

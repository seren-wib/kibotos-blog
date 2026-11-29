import { notFound } from 'next/navigation';

// Every address under a language that no route has (SDD 4.1.6): the 404 inside the shell.
export default function UnknownAddress(): never {
  notFound();
}

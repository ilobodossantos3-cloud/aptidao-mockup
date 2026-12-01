"use client";
// Os dados vivem no localStorage do browser: só desenha o conteúdo depois de o ler,
// para os formulários começarem com os dados certos (e não com os do servidor).
import { useSyncExternalStore } from "react";

const semSubscricao = () => () => {};

export default function SoNoBrowser({ children }) {
  const noBrowser = useSyncExternalStore(semSubscricao, () => true, () => false);
  return noBrowser ? children : null;
}

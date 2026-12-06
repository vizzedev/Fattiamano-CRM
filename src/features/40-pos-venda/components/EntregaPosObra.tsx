/**
 * DMC:    FTT-40-20-40-400A
 * Título: Pós-venda › Obra › Termo de entrega pelo celular (assinatura ou print do WhatsApp) e pós-obra
 * BREX:   FTT-00-00-00-022A
 */
import { useRef, useState, type PointerEvent } from 'react';
import { CheckCircle2, ImageUp, PenLine } from 'lucide-react';
import { data, horarioDaLoja } from '@/lib/formato';
import { Painel } from '@/components/ui';
import { fimDosAjustes } from '../logic';
import type { Obra } from '../schemas';
import { marcarPosObra, registrarTermo } from '../store';

const BOTAO = 'inline-flex items-center gap-1 rounded-md border border-borda px-2.5 py-1.5 text-xs font-medium hover:border-primaria hover:text-primaria';

/** Quadro de assinatura com o dedo ou o mouse (no exemplo, o desenho não é guardado). */
function QuadroAssinatura({ aoConfirmar }: { readonly aoConfirmar: () => void }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const [riscou, setRiscou] = useState(false);
  const ponto = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * e.currentTarget.width, y: ((e.clientY - r.top) / r.height) * e.currentTarget.height };
  };
  const comecar = (e: PointerEvent<HTMLCanvasElement>) => {
    const ctx = tela.current?.getContext('2d');
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = ponto(e);
    ctx.lineWidth = 2.5; ctx.lineCap = 'round'; ctx.strokeStyle = '#383D4B';
    ctx.beginPath(); ctx.moveTo(p.x, p.y);
  };
  const mover = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.buttons === 0) return;
    const ctx = tela.current?.getContext('2d');
    const p = ponto(e);
    ctx?.lineTo(p.x, p.y); ctx?.stroke();
    setRiscou(true);
  };
  return (
    <div className="flex flex-col gap-2">
      <canvas ref={tela} width={600} height={180} onPointerDown={comecar} onPointerMove={mover} aria-label="Assinatura do cliente" className="h-36 w-full touch-none rounded-2xl border border-dashed border-borda bg-superficie" />
      <div className="flex gap-2"><button type="button" disabled={!riscou} onClick={aoConfirmar} className="clay-primario rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-50">Confirmar assinatura</button></div>
    </div>
  );
}

function Termo({ obra }: { readonly obra: Obra }) {
  const [assinando, setAssinando] = useState(false);
  const hoje = horarioDaLoja().slice(0, 10);
  if (obra.termo) {
    return <p className="flex items-center gap-1.5 text-sm text-sucesso"><CheckCircle2 size={16} aria-hidden /> Termo registrado em {data(obra.termo.em)} {obra.termo.forma === 'assinatura' ? 'com assinatura no celular' : 'com print do WhatsApp'}.</p>;
  }
  const registrar = (forma: 'assinatura' | 'whatsapp') => registrarTermo(obra.id, { forma, em: hoje, por: 'Coordenação do pós-venda' });
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-texto-suave">Na vistoria, o cliente confere cada ambiente (com as fotos da montagem) e aceita a entrega de um destes jeitos:</p>
      {assinando ? <QuadroAssinatura aoConfirmar={() => registrar('assinatura')} /> : (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={BOTAO} onClick={() => setAssinando(true)}><PenLine size={14} aria-hidden /> Assinar no celular</button>
          <label className={`${BOTAO} cursor-pointer`}><ImageUp size={14} aria-hidden /> Anexar print do WhatsApp<input type="file" accept="image/*" className="sr-only" onChange={() => registrar('whatsapp')} /></label>
        </div>
      )}
    </div>
  );
}

function PosObra({ obra }: { readonly obra: Obra }) {
  const fim = fimDosAjustes(obra);
  if (obra.posObra.length === 0) return <p className="text-xs text-texto-suave">As visitas de pós-obra (30, 45 e 60 dias) aparecem aqui depois do termo de entrega.</p>;
  return (
    <div>
      {fim ? <p className="mb-2 text-xs text-texto-suave">Ajustes até {data(fim)}.</p> : null}
      <ul className="flex flex-col gap-1.5">
        {obra.posObra.map((p, i) => (
          <li key={`${p.data}-${p.descricao}`}>
            <label className="flex cursor-pointer items-start gap-2 text-sm">
              <input type="checkbox" checked={p.feito} onChange={() => marcarPosObra(obra.id, i)} className="mt-1 accent-(--cor-primaria)" />
              <span className={p.feito ? 'text-texto-suave line-through' : ''}><span className="tabular-nums">{data(p.data)}</span> · {p.descricao}</span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EntregaPosObra({ obra }: { readonly obra: Obra }) {
  return (
    <Painel titulo="Entrega e pós-obra">
      <div className="flex flex-col gap-4">
        <Termo obra={obra} />
        <PosObra obra={obra} />
      </div>
    </Painel>
  );
}

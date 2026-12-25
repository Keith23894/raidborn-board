import {
  CATEGORY_META,
  STATUS_META,
  type IdeaCategory,
  type IdeaStatus,
  type RoomState,
} from '../types/board';

export type AiPromptGoal = 'gdd' | 'raidborn_json' | 'qa_bugs' | 'story_world' | 'code';

export interface AiExportOptions {
  goal: AiPromptGoal;
  categories: IdeaCategory[];
  statuses: IdeaStatus[];
  includeConnections: boolean;
  includeAssets: boolean;
  includeScenes: boolean;
  includeModelingRequests: boolean;
  extraInstructions: string;
}

const GOAL_HEADERS: Record<AiPromptGoal, { title: string; instruction: string }> = {
  gdd: {
    title: 'Diseño de Escenarios, Mundo y Mecánicas (Raidborn)',
    instruction:
      'Analiza estas ideas interconectadas de Raidborn (escenarios, historia, personajes y fases). Evalúa si encajan con la identidad del juego, propón mejoras para que se vea y se sienta mejor al jugar, y señala huecos de diseño.',
  },
  story_world: {
    title: 'Mundo, Historia, Escenarios y Personajes (NPCs)',
    instruction:
      'Toma el grafo de escenarios, lore y personajes/NPCs conectados. Expande la historia de cada zona (por qué existe, qué ocurrió antes), profundiza la motivación de cada NPC y sugiere diálogos cortos y eventos jugables.',
  },
  qa_bugs: {
    title: 'Registro de Bugs y Errores de Diseño (Base de Datos QA)',
    instruction:
      'Revisa los bugs abiertos, los errores de diseño visual/jugabilidad y el historial de bugs ya solucionados (con cómo se arregló cada uno) para proponer soluciones a los pendientes sin reintroducir regresiones.',
  },
  raidborn_json: {
    title: 'Generación de Contenido Data-Driven para Raidborn (content/*.json)',
    instruction:
      'Convierte estas ideas en borradores JSON válidos compatibles con la estructura de Raidborn (`content/bosses.json`, `content/adventures.json`, `content/dialogues.json`, `content/events.json`, `content/maps.json`) listos para pasar por `npm run content:codegen`.',
  },
  code: {
    title: 'Brief Técnico para Implementar en Raidborn (TypeScript + Phaser 4)',
    instruction:
      'Usa estas tarjetas y conexiones como especificación técnica para Raidborn (Phaser 4 + React + Express/WS). Propón arquitectura limpia, cambios por archivo e implementación paso a paso.',
  },
};

export function generateAiMarkdown(state: RoomState, options: AiExportOptions): string {
  const goalInfo = GOAL_HEADERS[options.goal];
  const filteredCards = state.cards.filter(
    (c) => options.categories.includes(c.category) && options.statuses.includes(c.status)
  );
  const cardById = new Map(state.cards.map((c) => [c.id, c]));
  const filteredIds = new Set(filteredCards.map((c) => c.id));

  const lines: string[] = [];
  lines.push(`# ${state.projectTitle || 'RAIDBORN'} — ${goalInfo.title}`);
  lines.push(
    `> Sala: \`${state.roomCode}\` | Exportado desde **PixelForge Board** | Fecha: ${new Date().toLocaleString('es-MX')}`
  );
  lines.push('');
  lines.push('## Objetivo para la IA');
  lines.push(goalInfo.instruction);
  if (options.extraInstructions.trim()) {
    lines.push('');
    lines.push('**Instrucción adicional del equipo:**');
    lines.push(options.extraInstructions.trim());
  }

  if (state.designReminders?.length) {
    lines.push('');
    lines.push('## Criterios / Preguntas de Calidad del Equipo');
    state.designReminders.forEach((q) => lines.push(`- ${q}`));
  }

  lines.push('');
  lines.push(`## Tarjetas del Tablero (${filteredCards.length})`);
  if (filteredCards.length === 0) {
    lines.push('_No hay tarjetas que coincidan con los filtros seleccionados._');
  } else {
    const grouped = new Map<IdeaCategory, typeof filteredCards>();
    filteredCards.forEach((card) => {
      const list = grouped.get(card.category) || [];
      list.push(card);
      grouped.set(card.category, list);
    });

    for (const [cat, cards] of grouped.entries()) {
      lines.push('');
      lines.push(`### ${CATEGORY_META[cat].label}`);
      cards.forEach((c) => {
        lines.push(`- **${c.title}** [${STATUS_META[c.status].label}] _(por ${c.authorName})_`);
        if (c.body.trim()) {
          c.body
            .trim()
            .split('\n')
            .forEach((p) => lines.push(`  - Descripción: ${p}`));
        }
        if (c.details?.enemyTier) {
          lines.push(`  - Rango de enemigo: ${c.details.enemyTier}`);
        }
        if (c.details?.enemyMoves) {
          lines.push(`  - Ataques / Fases / Telegraphs: ${c.details.enemyMoves}`);
        }
        if (c.details?.progressionUnlock) {
          lines.push(`  - Progresión / Qué desbloquea: ${c.details.progressionUnlock}`);
        }
        if (c.details?.whatMakesItGreat) {
          lines.push(`  - Qué lo haría quedar bien / Mejora: ${c.details.whatMakesItGreat}`);
        }
        if (c.details?.npcWhyHere) {
          lines.push(`  - ¿Por qué está aquí (NPC)?: ${c.details.npcWhyHere}`);
        }
        if (c.details?.npcRoleAction) {
          lines.push(`  - ¿Qué hace / Rol?: ${c.details.npcRoleAction}`);
        }
        if (c.details?.deepLore) {
          lines.push(`  - Historia / Lore a fondo: ${c.details.deepLore}`);
        }
        if (c.details?.resolutionNote) {
          lines.push(
            `  - **SOLUCIÓN APLICADA${c.details.resolvedBy ? ` (por ${c.details.resolvedBy})` : ''}:** ${c.details.resolutionNote}`
          );
        }
        if (c.imageUrl || c.assetId || c.sketchDataUrl) {
          lines.push('  - _Incluye imagen/captura o boceto pixel-art adjunto._');
        }
        if (c.comments.length > 0) {
          lines.push('  - Notas del equipo:');
          c.comments.forEach((cm) => {
            lines.push(`    - **${cm.authorName}:** ${cm.text}`);
          });
        }
      });
    }
  }

  // Always highlight Solved Bugs Database when exporting QA or GDD
  const solvedBugs = state.cards.filter(
    (c) => (c.category === 'bug' || c.category === 'error_diseno') && c.status === 'solucionado'
  );
  if (solvedBugs.length > 0 && (options.goal === 'qa_bugs' || options.goal === 'code')) {
    lines.push('');
    lines.push(`## Historial en BD de Bugs y Errores de Diseño Solucionados (${solvedBugs.length})`);
    solvedBugs.forEach((b) => {
      const fix = b.details?.resolutionNote || 'Marcado como solucionado sin detalle extra.';
      lines.push(`- **[${CATEGORY_META[b.category].label}] ${b.title}** — Solución: ${fix}`);
    });
  }

  if (options.includeConnections) {
    const relevantConns = state.connections.filter(
      (cn) => filteredIds.has(cn.fromId) || filteredIds.has(cn.toId)
    );
    if (relevantConns.length > 0) {
      lines.push('');
      lines.push('## Conexiones entre Escenarios, Historia, NPCs y Fases');
      relevantConns.forEach((cn) => {
        const from = cardById.get(cn.fromId);
        const to = cardById.get(cn.toId);
        const fromTxt = from ? `[${CATEGORY_META[from.category].label}] ${from.title}` : 'Tarjeta';
        const toTxt = to ? `[${CATEGORY_META[to.category].label}] ${to.title}` : 'Tarjeta';
        const lbl = cn.label ? ` — _(${cn.label})_` : '';
        lines.push(`- **${fromTxt}** → **${toTxt}**${lbl}`);
      });
    }
  }

  if (state.mapWorkspace && state.mapWorkspace.extensions.length > 0) {
    lines.push('');
    lines.push(`## Extensiones y Sugerencias sobre el Mapa de Raidborn (${state.mapWorkspace.extensions.length})`);
    state.mapWorkspace.extensions.forEach((ext) => {
      const sizeStr =
        ext.shape === 'zone' && ext.widthM && ext.heightM
          ? ` | área ${ext.widthM}m×${ext.heightM}m`
          : '';
      lines.push(
        `- **[${ext.mapKey} · ${ext.kind.toUpperCase()}] ${ext.title}** (pos: X=${Math.round(ext.xM)}m, Y=${Math.round(ext.yM)}m${sizeStr}, por ${ext.authorName})`
      );
      if (ext.suggestion.trim()) {
        lines.push(`  - Sugerencia: ${ext.suggestion.trim()}`);
      }
    });
  }

  if (state.blueprints && state.blueprints.length > 0) {
    lines.push('');
    lines.push(`## Planos Arquitectónicos / Secciones de Nivel (${state.blueprints.length})`);
    state.blueprints.forEach((bp) => {
      lines.push(
        `- **${bp.name}** [Tipo: ${bp.worldType}] (${bp.shapes.length} secciones, ${bp.callouts.length} etiquetas de llamada, ${bp.arrows.length} caminos/flechas)`
      );
      bp.shapes.forEach((sh) => {
        const desc = sh.description ? ` — ${sh.description}` : '';
        lines.push(
          `  - [${sh.role.toUpperCase()} / ${sh.kind}] **${sh.label || 'Sección'}** (pos ${Math.round(sh.x)},${Math.round(sh.y)} | tamaño ${Math.round(sh.w)}×${Math.round(sh.h)})${desc}`
        );
      });
      bp.callouts.forEach((co) => {
        const sub = co.sublabel ? ` (${co.sublabel})` : '';
        lines.push(`  - Etiqueta de llamada: **${co.text}**${sub}`);
      });
      bp.arrows.forEach((ar) => {
        if (ar.label) lines.push(`  - Camino / Acceso: **${ar.label}**`);
      });
    });
  }

  if (state.rpgMaps && state.rpgMaps.length > 0) {
    lines.push('');
    lines.push(`## Prototipos RPG Top-Down 3/4 (${state.rpgMaps.length})`);
    state.rpgMaps.forEach((rm) => {
      const cellEntries = Object.entries(rm.cells);
      const labeled = cellEntries.filter(([, cell]) => cell.label || cell.note);
      const objectsCount = cellEntries.filter(([, cell]) => cell.object).length;
      lines.push(
        `- **${rm.name}** (${rm.cols}×${rm.rows} baldosas, ${objectsCount} objetos/estructuras)`
      );
      labeled.forEach(([coord, cell]) => {
        const extra = cell.note ? ` — ${cell.note}` : '';
        lines.push(
          `  - (${coord}) **${cell.label || cell.object || cell.ground}** [suelo: ${cell.ground}${cell.object ? `, objeto: ${cell.object}` : ''}]${extra}`
        );
      });
    });
  }

  if (options.includeScenes && state.scenes.length > 0) {
    lines.push('');
    lines.push('## Escenarios Armados en el Simulador 2D');
    state.scenes.forEach((sc) => {
      lines.push(`- **${sc.name}** (${sc.width}×${sc.height}px, ${sc.items.length} elementos)`);
    });
  }

  if (options.includeAssets && state.assets.length > 0) {
    lines.push('');
    lines.push('## Galería de Referencias y Assets');
    state.assets.forEach((a) => {
      const kindTag = a.kind === 'model3d' ? 'Modelo 3D' : 'Imagen';
      const note = a.notes ? ` — ${a.notes}` : '';
      lines.push(`- [${a.category} / ${kindTag}] **${a.name}**${note}`);
    });
  }

  if (options.includeModelingRequests && state.modelingRequests.length > 0) {
    lines.push('');
    lines.push('## Solicitudes de Modelado / Conceptos de Escenario');
    state.modelingRequests.forEach((req) => {
      lines.push(
        `- **${req.title}** (${req.mode === '3d-model' ? '3D' : 'Concepto 2D'} | ${req.stylePreset} | estado: ${req.status})`
      );
      lines.push(`  - Prompt: \`${req.prompt}\``);
    });
  }

  return lines.join('\n');
}

export function downloadTextFile(
  filename: string,
  content: string,
  mime = 'text/markdown;charset=utf-8'
) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

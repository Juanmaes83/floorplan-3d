/* SCULPT PSC-43 · Asistente SIMULADO del laboratorio: sin modelo, sin red, sin coste.
 *
 * Sustituye al asistente real solo para probar el circuito completo: recibe la pregunta y el contexto señalado,
 * informa de su estado (en cola → trabajando → terminado) y termina con una respuesta calculada localmente o con una
 * PROPUESTA real de RUBIK (js/assistant-proposals-core.js `plan`, con sus guardas). Nunca aplica nada: aplicar es
 * `apply` cuando la persona confirma. Entiende solo las sugerencias del laboratorio; ante texto libre pregunta,
 * declarando que aquí no hay modelo.
 */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports;
  const PA = node ? require('./point-ask-core.js') : root.RubikPointAskLab;
  const Proposals = node ? require('../../../../js/assistant-proposals-core.js') : root.RubikAssistantProposals;

  const mm = n => Number(n).toLocaleString('es-ES');
  // emit(status) is how the host reports to the pin; getProject() reads the CURRENT project (never a stored copy).
  function createLabHandler({getProject, emit, delay = 0}) {
    const wait = () => delay ? new Promise(r => setTimeout(r, delay)) : Promise.resolve();
    return async function handler(ask) {
      const {askId, text, context} = ask;
      const project = getProject(), check = PA.checkContext(project, context);
      if (!check.ok) return {ok: false, code: 'stale-context', message: 'Lo señalado ya no está en el proyecto: ' + check.errors.join(', ')};
      (async () => {
        emit({askId, status: 'queued'}); await wait();
        emit({askId, status: 'working', sentence: 'Leyendo lo señalado'}); await wait();
        emit(Object.assign({askId, status: 'ended', outcome: 'completed', asked: false, wroteScene: false}, answer(project, context, text)));
      })();
      return {ok: true};
    };
  }

  function answer(project, context, text) {
    const t = context.targets[0], s = context.suggestion;
    if (context.gesture === 'region') return {answer: `La zona cubre ${context.region.ids.length + context.region.more} elementos; los primeros: ${context.region.ids.slice(0, 5).join(', ')}.`};
    if (!t) return {asked: true, question: '¿Sobre qué elemento preguntas?'};
    if (s === 'room-area') return {answer: `${t.name}: ${String(t.sizeMm.areaM2).replace('.', ',')} m² (polígono de la estancia, caras interiores).`};
    if (s === 'opening-rooms') return {answer: t.rooms && t.rooms.length > 1 ? `Comunica ${t.name.split(' · ')[1].replace(' / ', ' y ')}.` : `Da a ${t.rooms && t.rooms.length ? 'una sola estancia: el otro lado no tiene estancia dibujada' : 'ninguna estancia dibujada'}.`};
    if (s === 'opening-size' || s === 'object-size') return {answer: Object.entries(t.sizeMm).map(([k, v]) => `${({width: 'ancho', height: 'alto', sill: 'antepecho', depth: 'fondo'})[k] || k} ${mm(v)} mm`).join(', ') + '.'};
    if (s === 'wall-length') return {answer: `Mide ${mm(t.sizeMm.length)} mm de eje, ${mm(t.sizeMm.thickness)} mm de grosor y ${mm(t.sizeMm.height)} mm de alto.`};
    if (s === 'wall-kind') return {answer: `Declarado como «${({'load-bearing': 'de carga', exterior: 'exterior', partition: 'tabique', low: 'murete', unknown: 'sin determinar', other: 'otro'})[t.structure] || t.structure}». Es una etiqueta del proyecto, no un dictamen técnico.`};
    if (s === 'room-floor') {
      const room = project.rooms.find(r => r.id === t.id), other = project.materials.find(m => m.category === 'floor' && m.id !== room.floorMaterialId);
      if (!other) return {answer: 'No hay otro suelo en este proyecto.'};
      return propose(project, 'set_room_floor_material', {roomId: t.id, materialId: other.id}, `Propongo cambiar el suelo a «${other.name}».`);
    }
    if (s === 'object-right') return propose(project, 'move_object', {objectId: t.id, dxMm: 300}, 'Propongo moverlo 30 cm a la derecha.');
    if (s === 'object-rotate') { const o = project.objects.find(x => x.id === t.id); return propose(project, 'move_object', {objectId: t.id, rotationDeg: (o.rotationDeg + 90) % 360}, 'Propongo girarlo 90°.'); }
    return {asked: true, question: `Este laboratorio no usa ningún modelo y solo entiende sus sugerencias. Sobre «${t.name}», elige una de ellas.`};
  }

  function propose(project, operation, params, sentence) {
    const r = Proposals.plan(project, operation, params, {
      materialLabel: id => (project.materials.find(m => m.id === id) || {}).name || id,
      objectLabel: o => o.name, roomLabel: r => r.name
    });
    if (!r.ok) return {answer: `No propongo nada: ${r.error.message}`};
    return {answer: sentence, proposal: r.proposal};
  }

  // Confirm = AG-3 apply on the CURRENT project (it refuses when the project changed since the proposal).
  function confirm(project, proposal) { return Proposals.apply(project, proposal); }

  const api = Object.freeze({createLabHandler, confirm, answer});
  if (node) module.exports = api; else root.RubikPointAskLabHost = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);

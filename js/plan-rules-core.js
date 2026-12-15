/* SCULPT AL-01 · Contrato común de hallazgos y perfiles de revisión del plano.
   Criterios, umbrales por defecto y textos de causa y corrección adaptados de ArchLang
   (src/lint/ruleset.ts, src/error-catalog*.ts, docs/error-codes.md),
   ChanMeng666/archlang@9cf98d7a9e67a88f0b4782599f721c44981533e3 (MIT, © 2026 Chan Meng).
   Licencia: docs/licenses/archlang-MIT.txt. Anexo: docs/product/sculpt-archlang-2026-12-15.md.
   Puro: no lee ni escribe el proyecto; solo describe hallazgos. Todo es orientativo, nunca de cumplimiento. */
(function (root) {
  'use strict';

  const DONOR = Object.freeze({
    donor: 'ArchLang', author: 'Chan Meng', license: 'MIT', repo: 'ChanMeng666/archlang',
    commit: '9cf98d7a9e67a88f0b4782599f721c44981533e3'
  });

  // Grado de la fuente de un umbral: 'V' texto oficial leído; 'S' fuente secundaria; 'M' fuente divulgativa (prensa de
  // consumo, no norma); null sin norma citada. El grado es el que da ArchLang al citar la fuente.
  const ref = (value, unit, source, grade = null) => Object.freeze({ value, unit, source, grade });
  const NO_NORM = 'Valor por defecto de ArchLang; sin norma citada';

  // Perfil por defecto: los umbrales de RUBIK que ya existían se conservan tal cual (AL-01 no cambia
  // comportamiento) y los nuevos son los valores por defecto de ArchLang, con su fuente cuando la tienen.
  const PROFILES = Object.freeze({
    'rubik-predeterminado': Object.freeze({
      id: 'rubik-predeterminado',
      label: { es: 'Predeterminado de RUBIK', en: 'RUBIK default', zh: 'RUBIK 默认' },
      thresholds: Object.freeze({
        minDoorWidthMm: ref(700, 'mm', 'Pauta interna de RUBIK, igual al valor por defecto de ArchLang; sin norma citada'),
        entranceDoorWidthMm: ref(900, 'mm', 'Pauta interna de RUBIK; sin norma citada'),
        doorwayLandingMm: ref(300, 'mm', NO_NORM),
        doorwayWidthMm: ref(1200, 'mm', 'ArchLang PS2.11e: anchura de un paso juzgado como puerta'),
        swingClearanceMm: ref(0, 'mm', NO_NORM),
        maxHingedLeafMm: ref(1219, 'mm', 'International Building Code 2018, 1010.1.1 (48 in), citado por ArchLang', 'S'),
        exitApproachMm: ref(914, 'mm', 'International Residential Code R311.3 (36 in), citado por ArchLang', 'S'),
        pocketRunClearanceMm: ref(50, 'mm', NO_NORM),
        pocketRunRatio: ref(0.05, 'ratio', NO_NORM),
        minCornerNibRatio: ref(1, 'ratio', 'ArchLang ADR 0018: el machón no baja del espesor del muro'),
        minJunctionNibMm: ref(100, 'mm', NO_NORM),
        junctionNibThicknessRatio: ref(0.5, 'ratio', NO_NORM),
        minMullionMm: ref(100, 'mm', NO_NORM),
        // SCULPT AL-03 · Mobiliario y holguras (ArchLang src/lint/ruleset.ts y src/lint/rules/clearances.ts).
        fixtureWallTolMm: ref(300, 'mm', 'ArchLang (FIXTURE_WALL_TOL_MM): un lado se apoya en un muro a menos de esta distancia de su eje; sin norma citada'),
        roomContainmentSlackMm: ref(100, 'mm', 'ArchLang (ROOM_CONTAINMENT_SLACK_MM): franja del muro que puede pisar un mueble; sin norma citada'),
        wcSideClearanceMm: ref(400, 'mm', 'Approved Document M, vol. 1 (2015), M4(2) diagrama 2.5: eje del inodoro a 400–500 mm del lateral; se toma el extremo bajo. Citado por ArchLang', 'V'),
        wcAccessibleSideWallMaxMm: ref(500, 'mm', 'Approved Document M, vol. 1 (2015), M4(2) diagrama 2.5 y M4(3) diagramas 3.11 y 3.16; ADA 2010, 604.2 como fuente secundaria. Citado por ArchLang', 'V'),
        hobLandingMm: ref(305, 'mm', 'NKBA Kitchen Planning Guidelines, pauta 17 (12 in a un lado de la placa). Citado por ArchLang', 'V'),
        hobLandingLongMm: ref(381, 'mm', 'NKBA Kitchen Planning Guidelines, pauta 17 (15 in al otro lado). Citado por ArchLang', 'V'),
        bedMinLengthMm: ref(1900, 'mm', 'Which? (Reino Unido), guía de tamaños de colchón, 8 de mayo de 2026: largo de la cama individual pequeña. Citado por ArchLang', 'M'),
        bedMinWidthMm: ref(750, 'mm', 'Which? (Reino Unido), guía de tamaños de colchón, 8 de mayo de 2026: ancho de la cama individual pequeña. Citado por ArchLang', 'M'),
        seatTableReachMm: ref(600, 'mm', 'ArchLang (seatTableReachMm): una silla a esta distancia de una mesa o escritorio se usa en ella; convención, sin norma citada')
      })
    })
  });
  const DEFAULT_PROFILE = 'rubik-predeterminado';

  function profileOf(id) {
    const profile = PROFILES[id || DEFAULT_PROFILE];
    if (!profile) throw Error('Perfil de revisión desconocido: ' + id);
    return profile;
  }
  const threshold = (profile, key) => {
    const r = profileOf(profile).thresholds[key];
    if (!r) throw Error('Umbral desconocido: ' + key);
    return r;
  };

  // Catálogo: título, causa y corrección por código, traducidos de la documentación del donante.
  const t = (es, en, zh) => Object.freeze({ es, en, zh });
  const CATALOG = Object.freeze({
    W_DOOR_CLEARANCE: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Puerta estrecha', 'Narrow door', '门过窄'),
      cause: t('La puerta es más estrecha que el paso libre mínimo del perfil.', 'The door is narrower than the profile minimum clear width.', '门宽小于该配置的最小净宽。'),
      fix: t('Ensanchar la puerta hasta el mínimo del perfil.', 'Widen the door to the profile minimum.', '将门加宽至最小值。') },
    W_SWING_OBSTRUCTED: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Barridos de puertas que se cruzan', 'Door swings that clash', '门扇开启范围冲突'),
      cause: t('Las hojas de dos puertas chocan al abrir.', 'Two door leaves collide when they open.', '两扇门开启时相互碰撞。'),
      fix: t('Cambiar la bisagra o el sentido de una de las puertas, o separarlas.', 'Flip the hinge or swing of one door, or move them apart.', '改变其中一扇门的铰链或开启方向，或将其分开。') },
    W_DOORWAY_BLOCKED: { family: 'openings', file: 'src/lint/rules/doorway.ts',
      title: t('Paso ocupado', 'Blocked doorway', '门口被占用'),
      cause: t('Un mueble ocupa el rellano de paso a un lado u otro del hueco: no se puede cruzar aunque la puerta esté abierta.', 'A piece of furniture stands in the walk-through landing on one side of the opening: it cannot be crossed even with the door open.', '家具占据了洞口两侧的通行区域，即使门开着也无法通过。'),
      fix: t('Apartar el mueble del rellano o mover el hueco.', 'Move the piece out of the landing, or move the opening.', '将家具移出通行区域，或移动洞口。') },
    W_DOOR_NEAR_CORNER: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Puerta pegada a la esquina', 'Door tight to a corner', '门过于靠近墙角'),
      cause: t('Entre la jamba y la esquina queda menos muro que su espesor: el machón deja de leerse como muro.', 'The jamb leaves less wall to the corner than the wall is thick: the nib stops reading as wall.', '门框到墙角的墙段小于墙厚。'),
      fix: t('Alejar la puerta de la esquina hasta dejar al menos el espesor del muro.', 'Move the door away from the corner to leave at least the wall thickness.', '将门移离墙角，至少留出墙厚。') },
    W_LEAF_ACROSS_DOORWAY: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Hoja abierta delante de otra puerta', 'Open leaf across another doorway', '门扇开启后挡住另一门口'),
      cause: t('Al abrirse del todo, la hoja queda atravesada en el rellano de otra puerta.', 'Fully open, the leaf parks across another doorway\'s landing.', '门完全打开后挡在另一扇门的通行区域。'),
      fix: t('Cambiar la bisagra o el sentido de la puerta, o separar los huecos.', 'Flip the hinge or swing, or move the openings apart.', '改变铰链或开启方向，或分开两个洞口。') },
    W_LEAF_TOO_WIDE: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Hoja demasiado ancha', 'Leaf too wide', '门扇过宽'),
      cause: t('Una hoja batiente es más ancha de lo que se fabrica y se cuelga.', 'A swinging leaf is wider than a door is made to hang and swing.', '平开门扇宽度超过常规制作尺寸。'),
      fix: t('Hacerla de dos hojas, corredera o plegable, o estrecharla.', 'Make it a pair of leaves, sliding or folding, or narrow it.', '改为双扇、推拉或折叠门，或减小宽度。') },
    W_POCKET_RUN: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Corredera sin muro donde correr', 'Sliding door with no wall to slide along', '推拉门无可滑动的墙段'),
      cause: t('La hoja corredera no tiene a ningún lado un tramo de muro libre de su anchura más la holgura.', 'The sliding panel has no free stretch of wall beside it as long as its width plus the allowance.', '推拉门两侧都没有足够长的空墙段。'),
      fix: t('Mover la puerta hacia un tramo libre o liberar el muro contiguo.', 'Move the door toward a free stretch, or clear the wall beside it.', '将门移向空墙段，或清空旁边的墙。') },
    W_EXIT_APPROACH_BLOCKED: { family: 'openings', file: 'src/lint/rules/doors.ts',
      title: t('Salida exterior con muebles delante', 'Exterior exit with furniture in front', '外门内侧有家具阻挡'),
      cause: t('Un mueble ocupa el espacio libre interior que necesita la puerta de entrada.', 'A piece stands in the clear floor inside the entrance door.', '家具占据了入户门内侧所需的净空。'),
      fix: t('Apartar el mueble de la zona libre de la entrada.', 'Move the piece out of the entrance clear floor.', '将家具移出入口净空区域。') },
    W_CONNECTOR_AMBIGUOUS: { family: 'openings', file: 'src/lint/rules/openings.ts',
      title: t('Hueco que no une dos estancias', 'Opening that does not join two rooms', '洞口未连接两个房间'),
      cause: t('La puerta o el paso no une limpiamente dos estancias: da a la misma estancia por ambos lados o a varias a la vez.', 'The door or opening does not join two rooms cleanly: the same room on both sides, or several at once.', '门或洞口两侧为同一房间，或同时通向多个房间。'),
      fix: t('Revisar los contornos de las estancias junto al hueco o mover el hueco.', 'Check the room outlines next to the opening, or move it.', '检查洞口旁的房间轮廓，或移动洞口。') },
    W_OPENING_AT_JUNCTION: { family: 'openings', file: 'src/lint/rules/openings.ts',
      title: t('Hueco contra un encuentro de muros', 'Opening at a wall junction', '洞口位于墙体交接处'),
      cause: t('El hueco invade el encuentro con otro muro o deja junto a la jamba un machón demasiado corto.', 'The opening runs into another wall, or leaves too short a nib beside a jamb.', '洞口侵入墙体交接处，或门框旁墙段过短。'),
      fix: t('Desplazar el hueco hasta dejar el machón mínimo.', 'Shift the opening to leave the minimum nib.', '移动洞口，留出最小墙段。') },
    W_OPENING_LONGER_THAN_WALL: { family: 'openings', file: 'src/lint/rules/openings.ts',
      title: t('Hueco más largo que el muro', 'Opening longer than its wall', '洞口长于墙体'),
      cause: t('El hueco es más ancho que el muro que lo aloja.', 'The opening is wider than its host wall.', '洞口宽度大于所在墙体。'),
      fix: t('Estrechar el hueco o alargar el muro.', 'Narrow the opening or lengthen the wall.', '减小洞口宽度或加长墙体。') },
    W_OPENING_OVERLAP: { family: 'openings', file: 'src/lint/rules/openings.ts',
      title: t('Huecos superpuestos', 'Overlapping openings', '洞口重叠'),
      cause: t('Dos huecos del mismo muro se solapan o dejan entre ellos un machón más fino que un parteluz.', 'Two openings on one wall overlap or leave a pier thinner than a mullion.', '同一墙上两个洞口重叠，或间隔小于窗间柱。'),
      fix: t('Separar los huecos o unirlos en uno solo.', 'Separate the openings or merge them into one.', '分开两个洞口或合并为一个。') },
    W_OPENING_PAST_WALL_END: { family: 'openings', file: 'src/lint/rules/openings.ts',
      title: t('Hueco más allá del final del muro', 'Opening past the wall end', '洞口超出墙端'),
      cause: t('El hueco sobrepasa el extremo libre de su muro.', 'The opening runs past the free end of its wall.', '洞口超出墙体的自由端。'),
      fix: t('Desplazar el hueco dentro del muro.', 'Shift the opening back onto the wall.', '将洞口移回墙内。') },
    W_WET_ROOM_DOOR: { family: 'openings', file: 'src/lint/rules/privacy.ts',
      title: t('Puerta de baño o aseo', 'Bathroom or WC door', '卫生间门'),
      cause: t('El baño o aseo no puede cerrarse, abre directamente a la cocina o al comedor, o hace de paso entre dos estancias.', 'The bathroom or WC cannot be closed, opens straight onto the kitchen or dining room, or is a passage between two rooms.', '卫生间无法关闭、直接通向厨房或餐厅，或成为两房间之间的通道。'),
      fix: t('Darle una puerta propia, abrirla a un distribuidor o cerrar uno de sus accesos.', 'Give it its own door, open it onto a hall, or close one of its doors.', '设置独立门，开向过道，或关闭其中一个入口。') },
    // SCULPT AL-03 · Mobiliario y holguras.
    W_FIXTURE_FLOATING: { family: 'furniture', file: 'src/lint/rules/furniture.ts',
      title: t('Pieza de pared en medio de la estancia', 'Wall fixture floating in the room', '靠墙设备悬空于房间中'),
      cause: t('Un inodoro, lavabo, fregadero, encimera, electrodoméstico o equipo que va contra un muro no tiene ninguno detrás de ningún lado.', 'A WC, basin, sink, worktop, appliance or unit that goes against a wall has none behind any side.', '应靠墙的设备任何一侧都没有墙。'),
      fix: t('Llevarla contra un muro, con la espalda apoyada en él.', 'Move it against a wall, with its back on it.', '将其移至墙边，背面靠墙。') },
    W_FIXTURE_BACK_TO_ROOM: { family: 'furniture', file: 'src/lint/rules/furniture.ts',
      title: t('Pieza de espaldas a la estancia', 'Fixture with its back to the room', '设备背对房间'),
      cause: t('La pieza toca un muro, pero no con la espalda: está girada o tiene el ancho y el fondo cambiados.', 'The piece touches a wall, but not with its back: it is turned, or its width and depth are swapped.', '家具靠墙但并非背面靠墙：方向或宽深有误。'),
      fix: t('Girarla hasta que la espalda quede contra el muro, o cambiar ancho por fondo.', 'Rotate it until its back is on the wall, or swap width and depth.', '旋转使背面靠墙，或交换宽度与深度。') },
    W_FIXTURE_WRONG_ROOM: { family: 'furniture', file: 'src/lint/rules/furniture.ts',
      title: t('Mueble fuera de su estancia', 'Piece outside its room', '家具超出所属房间'),
      cause: t('El mueble está asignado a una estancia, pero su huella sale de ella.', 'The piece is assigned to a room, but its footprint leaves it.', '家具属于某房间，但占地超出该房间。'),
      fix: t('Moverlo dentro de la estancia o asignarlo a la que ocupa.', 'Move it into the room, or assign it to the room it occupies.', '将其移回房间内，或改为所在房间。') },
    W_FURN_CLEARANCE: { family: 'furniture', file: 'src/lint/rules/furniture.ts',
      title: t('Poco espacio libre delante', 'Not enough clear space in front', '前方净空不足'),
      cause: t('Otro mueble ocupa el espacio libre que la pieza necesita delante para usarse.', 'Another piece stands in the clear space the fixture needs in front to be used.', '其他家具占据了设备前方使用所需的净空。'),
      fix: t('Apartar el otro mueble, girar la pieza hacia suelo libre o llevarla a otro tramo de muro.', 'Move the other piece away, turn the fixture to face clear floor, or move it to another wall run.', '移开其他家具、旋转设备朝向空地，或移至其他墙段。') },
    W_FOOTPRINT_TRANSPOSED: { family: 'furniture', file: 'src/lint/rules/footprint.ts',
      title: t('Ancho y fondo cambiados', 'Width and depth swapped', '宽深颠倒'),
      cause: t('Una pieza que se fabrica con una sola forma tiene el lado largo donde debería tener el corto.', 'A piece made in one shape has its long side where the short one should be.', '单一形状的家具长短边颠倒。'),
      fix: t('Intercambiar ancho y fondo y girarla si hace falta.', 'Swap width and depth, and rotate it if needed.', '交换宽度与深度，必要时旋转。') },
    W_BED_UNDERSIZED: { family: 'furniture', file: 'src/lint/rules/footprint.ts',
      title: t('Cama demasiado pequeña', 'Bed too small', '床过小'),
      cause: t('La cama es más corta o más estrecha que la individual más pequeña que se vende.', 'The bed is shorter or narrower than the smallest single sold.', '床小于市售最小单人床。'),
      fix: t('Darle al menos el largo y el ancho de una cama individual pequeña.', 'Give it at least the length and width of a small single bed.', '至少采用小单人床的长宽。') },
    W_WC_SIDE_CLEARANCE: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Inodoro sin holgura lateral', 'WC without side clearance', '马桶侧向空间不足'),
      cause: t('Un muro, un mueble o el barrido de una puerta queda demasiado cerca del eje del inodoro.', 'A wall, a piece or a door swing is too close to the WC centreline.', '墙、家具或门扇开启范围距马桶中线过近。'),
      fix: t('Desplazar el inodoro a lo largo de su muro o apartar lo que tiene al lado.', 'Slide the WC along its wall, or move what stands beside it.', '沿墙移动马桶，或移开旁边的物体。') },
    W_ACCESSIBLE_WC_SIDE_WALL: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Aseo accesible sin muro lateral cerca', 'Accessible WC without a near side wall', '无障碍卫生间侧墙过远'),
      cause: t('En una estancia accesible, el inodoro queda lejos de todo muro lateral: no hay donde fijar una barra ni apoyarse en la transferencia.', 'In an accessible room the WC stands far from every side wall: nowhere to fix a grab rail or lean on a side transfer.', '无障碍房间中马桶远离侧墙，无法安装扶手。'),
      fix: t('Llevar el inodoro a una esquina, con el eje cerca del muro lateral.', 'Move the WC into a corner, its centreline near the side wall.', '将马桶移至墙角，中线靠近侧墙。') },
    W_FURNITURE_OVER_WINDOW: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Mueble delante de una ventana', 'Furniture in front of a window', '家具遮挡窗户'),
      cause: t('Un mueble alto tapa una ventana, o un mueble pegado al muro tapa un ventanal que llega al suelo.', 'A tall unit covers a window, or a piece against the wall covers a floor-length window.', '高柜遮挡窗户，或靠墙家具遮挡落地窗。'),
      fix: t('Desplazar el mueble a un tramo de muro sin ventana.', 'Move the piece to a stretch of wall with no window.', '将家具移至无窗墙段。') },
    W_HOB_UNDER_WINDOW: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Placa bajo una ventana', 'Hob under a window', '灶台位于窗下'),
      cause: t('La placa de cocina está delante de una ventana.', 'The hob stands in front of a window.', '灶台位于窗前。'),
      fix: t('Llevar la placa a un tramo de encimera sin ventana.', 'Move the hob to a stretch of worktop with no window.', '将灶台移至无窗台面段。') },
    W_HOB_FRIDGE_GAP: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Mueble alto junto a la placa', 'Tall unit beside the hob', '高柜紧邻灶台'),
      cause: t('Un frigorífico, una columna o un armario alto queda pegado a la placa, sin encimera entre medias.', 'A fridge, a tall column or a tall cabinet stands next to the hob with no worktop between.', '冰箱或高柜紧贴灶台，中间没有台面。'),
      fix: t('Dejar encimera entre la placa y el mueble alto.', 'Leave worktop between the hob and the tall unit.', '在灶台与高柜之间留出台面。') },
    W_HOB_NO_LANDING: { family: 'furniture', file: 'src/lint/rules/clearances.ts',
      title: t('Placa sin encimera a los lados', 'Hob without worktop beside it', '灶台两侧台面不足'),
      cause: t('A un lado o a los dos falta encimera continua donde dejar una olla.', 'One or both sides lack continuous worktop to land a pan.', '一侧或两侧缺少可放锅的连续台面。'),
      fix: t('Alargar la encimera junto a la placa o mover la placa por el tramo.', 'Extend the worktop beside the hob, or move the hob along the run.', '加长灶台旁台面，或沿台面移动灶台。') },
    W_SEAT_FACING_AWAY: { family: 'furniture', file: 'src/lint/rules/furniture-relations.ts',
      title: t('Silla de espaldas a la mesa', 'Chair facing away from its table', '椅子背对桌子'),
      cause: t('Una silla está al alcance de una mesa o escritorio, pero mira hacia otro lado.', 'A chair stands within reach of a table or desk but faces the other way.', '椅子靠近桌子却朝向别处。'),
      fix: t('Girar la silla hacia la mesa.', 'Turn the chair to face the table.', '将椅子转向桌子。') },
    W_SEAT_FACING_WALL: { family: 'furniture', file: 'src/lint/rules/furniture-relations.ts',
      title: t('Sofá o sillón de cara al muro', 'Sofa or armchair facing a wall', '沙发正面贴墙'),
      cause: t('El frente del asiento está sobre la cara de un muro: no se puede sentar nadie.', 'The seat front is on a wall face: nobody can sit on it.', '座椅正面贴墙，无法就座。'),
      fix: t('Girarlo para apoyar la espalda en el muro, o llevarlo hacia la estancia.', 'Turn it so its back is on the wall, or move it into the room.', '旋转使背面靠墙，或移入房间。') },
    W_TABLE_NO_SEAT: { family: 'furniture', file: 'src/lint/rules/room-contents.ts',
      title: t('Mesa sin asientos', 'Table with no seats', '餐桌无座椅'),
      cause: t('Una mesa de comer está en una estancia de día que no tiene ninguna silla ni taburete.', 'A dining table stands in a day room with no chair or stool.', '日间房间中的餐桌没有椅子或凳子。'),
      fix: t('Poner sillas junto a la mesa.', 'Put chairs beside the table.', '在餐桌旁放置椅子。') }
  });

  // Hallazgo único: lo que mide, frente a qué umbral, con qué fuente y de qué criterio procede.
  // `reference` explícita solo cuando el valor no es un umbral del perfil sino del catálogo de piezas (fondo libre por tipo).
  function finding({ code, ids, levelId = null, status = 'review', measured = null, thresholdKey = null, reference: own = null, profile = DEFAULT_PROFILE, params = {}, message, evidence }) {
    const entry = CATALOG[code];
    if (!entry) throw Error('Código sin catálogo: ' + code);
    if (!message || typeof message.es !== 'string' || typeof message.en !== 'string' || typeof message.zh !== 'string') throw Error('Mensaje sin los tres idiomas: ' + code);
    const reference = thresholdKey ? { key: thresholdKey, ...threshold(profile, thresholdKey) } : own ? { grade: null, ...own } : null;
    return {
      code, family: entry.family, ids: ids.slice(), levelId, status, profile, measured, reference,
      params, message, evidence: evidence || null,
      origin: { ...DONOR, code, file: entry.file }
    };
  }

  const pick = (texts, lang) => texts[lang] || texts.es;
  const attribution = lang => pick(t('Criterio adaptado de ArchLang (MIT, Chan Meng)', 'Criterion adapted from ArchLang (MIT, Chan Meng)', '规则改编自 ArchLang（MIT，Chan Meng）'), lang);

  const api = { DONOR, PROFILES, DEFAULT_PROFILE, CATALOG, profileOf, threshold, finding, pick, attribution };
  if (typeof module === 'object') module.exports = api;
  else root.FloorPlanRulesCore = api;
})(globalThis);

const fs = require("fs");

const elements = [
  // Top level
  {
    id: "Start_Main",
    type: "startEvent",
    name: "Desejo de comer bolo",
    x: 60,
    y: 150,
    w: 36,
    h: 36,
    lane: "Lane_Cozinheiro",
    color: "green",
  },
  {
    id: "Task_Separar",
    type: "task",
    name: "Separar os ingredientes",
    x: 140,
    y: 128,
    w: 100,
    h: 80,
    lane: "Lane_Cozinheiro",
  },
  {
    id: "DataObject_Receita",
    type: "dataObjectReference",
    name: "Receita de Bolo",
    x: 170,
    y: 240,
    w: 36,
    h: 50,
    lane: "Lane_Cozinheiro",
  },
  {
    id: "Gateway_Todos",
    type: "exclusiveGateway",
    name: "Ingredientes ok?",
    x: 280,
    y: 143,
    w: 50,
    h: 50,
    lane: "Lane_Cozinheiro",
  },
  {
    id: "End_Cancel",
    type: "endEvent",
    name: "Cancelado",
    x: 287,
    y: 50,
    w: 36,
    h: 36,
    lane: "Lane_Cozinheiro",
    color: "red",
  },
  {
    id: "Par_Split",
    type: "parallelGateway",
    name: "Iniciar preparo",
    x: 360,
    y: 143,
    w: 50,
    h: 50,
    lane: "Lane_Cozinheiro",
  },

  // SubProcess Massa
  {
    id: "Sub_Massa",
    type: "subProcess",
    name: "Preparar Massa Base",
    x: 450,
    y: 80,
    w: 380,
    h: 160,
    lane: "Lane_Cozinheiro",
  },
  {
    id: "Start_M",
    type: "startEvent",
    name: "Iniciar",
    x: 470,
    y: 142,
    w: 36,
    h: 36,
    parent: "Sub_Massa",
    color: "green",
  },
  {
    id: "Task_Misturar",
    type: "task",
    name: "Bater ingredientes",
    x: 530,
    y: 120,
    w: 100,
    h: 80,
    parent: "Sub_Massa",
  },
  {
    id: "Task_Untar",
    type: "task",
    name: "Untar forma",
    x: 660,
    y: 120,
    w: 100,
    h: 80,
    parent: "Sub_Massa",
  },
  {
    id: "End_M",
    type: "endEvent",
    name: "Massa Pronta",
    x: 780,
    y: 142,
    w: 36,
    h: 36,
    parent: "Sub_Massa",
    color: "red",
  },

  // SubProcess Forno
  {
    id: "Sub_Forno",
    type: "subProcess",
    name: "Aquecimento e Forno",
    x: 450,
    y: 320,
    w: 480,
    h: 160,
    lane: "Lane_Forno",
  },
  {
    id: "Start_F",
    type: "startEvent",
    name: "Iniciar",
    x: 470,
    y: 382,
    w: 36,
    h: 36,
    parent: "Sub_Forno",
    color: "green",
  },
  {
    id: "Task_PreAq",
    type: "task",
    name: "Pré-aquecer",
    x: 530,
    y: 360,
    w: 100,
    h: 80,
    parent: "Sub_Forno",
  },
  {
    id: "Timer_15",
    type: "intermediateCatchEvent",
    name: "15 min",
    x: 660,
    y: 382,
    w: 36,
    h: 36,
    parent: "Sub_Forno",
    color: "yellow",
  },
  {
    id: "Task_Assar",
    type: "task",
    name: "Assar no Forno",
    x: 730,
    y: 360,
    w: 100,
    h: 80,
    parent: "Sub_Forno",
  },
  {
    id: "End_F",
    type: "endEvent",
    name: "Pronto",
    x: 870,
    y: 382,
    w: 36,
    h: 36,
    parent: "Sub_Forno",
    color: "red",
  },

  // Join & Check
  {
    id: "Par_Join",
    type: "parallelGateway",
    name: "Sincronizar",
    x: 960,
    y: 143,
    w: 50,
    h: 50,
    lane: "Lane_Cozinheiro",
  },
  {
    id: "Task_Furar",
    type: "task",
    name: "Colocar no forno / Testar com palito",
    x: 1050,
    y: 128,
    w: 100,
    h: 80,
    lane: "Lane_Cozinheiro",
  },
  {
    id: "Gateway_Ponto",
    type: "exclusiveGateway",
    name: "Palito limpo?",
    x: 1190,
    y: 143,
    w: 50,
    h: 50,
    lane: "Lane_Cozinheiro",
  },
  {
    id: "Task_AssarMais",
    type: "task",
    name: "Assar mais 5 min",
    x: 1165,
    y: 360,
    w: 100,
    h: 80,
    lane: "Lane_Forno",
  },

  // Finalization Setup
  {
    id: "Par_Split2",
    type: "parallelGateway",
    name: "",
    x: 1280,
    y: 143,
    w: 50,
    h: 50,
    lane: "Lane_Cozinheiro",
  },
  {
    id: "Task_Retirar",
    type: "task",
    name: "Retirar e Esfriar",
    x: 1370,
    y: 128,
    w: 100,
    h: 80,
    lane: "Lane_Cozinheiro",
  },

  // SubProcess Cobertura
  {
    id: "Sub_Cobertura",
    type: "subProcess",
    name: "Preparo da Cobertura",
    x: 1330,
    y: 520,
    w: 400,
    h: 160,
    lane: "Lane_Fogao",
  },
  {
    id: "Start_C",
    type: "startEvent",
    name: "Iniciar",
    x: 1350,
    y: 582,
    w: 36,
    h: 36,
    parent: "Sub_Cobertura",
    color: "green",
  },
  {
    id: "Task_Derreter",
    type: "task",
    name: "Misturar Ingredientes",
    x: 1420,
    y: 560,
    w: 100,
    h: 80,
    parent: "Sub_Cobertura",
  },
  {
    id: "Task_Ferver",
    type: "task",
    name: "Ferver e Engrossar",
    x: 1550,
    y: 560,
    w: 100,
    h: 80,
    parent: "Sub_Cobertura",
  },
  {
    id: "End_C",
    type: "endEvent",
    name: "Pronta",
    x: 1670,
    y: 582,
    w: 36,
    h: 36,
    parent: "Sub_Cobertura",
    color: "red",
  },

  {
    id: "Par_Join2",
    type: "parallelGateway",
    name: "Aguardar",
    x: 1770,
    y: 143,
    w: 50,
    h: 50,
    lane: "Lane_Cozinheiro",
  },
  {
    id: "Task_Despejar",
    type: "task",
    name: "Despejar Cobertura",
    x: 1860,
    y: 128,
    w: 100,
    h: 80,
    lane: "Lane_Cozinheiro",
  },
  {
    id: "End_Main",
    type: "endEvent",
    name: "Bolo Pronto!",
    x: 2000,
    y: 150,
    w: 36,
    h: 36,
    lane: "Lane_Cozinheiro",
    color: "red",
  },
];

const flows = [
  // Top Level
  { id: "f0", source: "Start_Main", target: "Task_Separar" },
  { id: "f1", source: "Task_Separar", target: "Gateway_Todos" },
  { id: "f2", source: "Gateway_Todos", target: "End_Cancel", name: "Não" },
  { id: "f3", source: "Gateway_Todos", target: "Par_Split", name: "Sim" },
  { id: "f4", source: "Par_Split", target: "Sub_Massa" },
  { id: "f5", source: "Par_Split", target: "Sub_Forno" },

  { id: "f6", source: "Sub_Massa", target: "Par_Join" },
  { id: "f7", source: "Sub_Forno", target: "Par_Join" },
  { id: "f8", source: "Par_Join", target: "Task_Furar" },
  { id: "f9", source: "Task_Furar", target: "Gateway_Ponto" },
  { id: "f10", source: "Gateway_Ponto", target: "Task_AssarMais", name: "Não" },
  { id: "f11", source: "Task_AssarMais", target: "Task_Furar" },
  { id: "f12", source: "Gateway_Ponto", target: "Par_Split2", name: "Sim" },

  { id: "f13", source: "Par_Split2", target: "Task_Retirar" },
  { id: "f14", source: "Par_Split2", target: "Sub_Cobertura" },
  { id: "f15", source: "Task_Retirar", target: "Par_Join2" },
  { id: "f16", source: "Sub_Cobertura", target: "Par_Join2" },
  { id: "f17", source: "Par_Join2", target: "Task_Despejar" },
  { id: "f18", source: "Task_Despejar", target: "End_Main" },

  // Inside Sub_Massa
  {
    id: "fs_m1",
    source: "Start_M",
    target: "Task_Misturar",
    parent: "Sub_Massa",
  },
  {
    id: "fs_m2",
    source: "Task_Misturar",
    target: "Task_Untar",
    parent: "Sub_Massa",
  },
  { id: "fs_m3", source: "Task_Untar", target: "End_M", parent: "Sub_Massa" },

  // Inside Sub_Forno
  { id: "fs_f1", source: "Start_F", target: "Task_PreAq", parent: "Sub_Forno" },
  {
    id: "fs_f2",
    source: "Task_PreAq",
    target: "Timer_15",
    parent: "Sub_Forno",
  },
  {
    id: "fs_f3",
    source: "Timer_15",
    target: "Task_Assar",
    parent: "Sub_Forno",
  },
  { id: "fs_f4", source: "Task_Assar", target: "End_F", parent: "Sub_Forno" },

  // Inside Sub_Cobertura
  {
    id: "fs_c1",
    source: "Start_C",
    target: "Task_Derreter",
    parent: "Sub_Cobertura",
  },
  {
    id: "fs_c2",
    source: "Task_Derreter",
    target: "Task_Ferver",
    parent: "Sub_Cobertura",
  },
  {
    id: "fs_c3",
    source: "Task_Ferver",
    target: "End_C",
    parent: "Sub_Cobertura",
  },
];

const associations = [
  { id: "assoc_1", source: "Task_Separar", target: "DataObject_Receita" },
];

let xml = `<?xml version="1.0" encoding="UTF-8"?>
<semantic:definitions xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
  xmlns:di="http://www.omg.org/spec/DD/20100524/DI"
  xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI"
  xmlns:dc="http://www.omg.org/spec/DD/20100524/DC"
  xmlns:bioc="http://bpmn.io/schema/bpmn/biocolor/1.0"
  xmlns:color="http://www.omg.org/spec/BPMN/non-normative/color/1.0"
  xmlns:semantic="http://www.omg.org/spec/BPMN/20100524/MODEL"
  id="Definitions_1" targetNamespace="http://bpmn.io/schema/bpmn">
  
  <semantic:process id="Process_Bolo" isExecutable="false">
    <semantic:laneSet id="LaneSet_Cozinha">
      <semantic:lane id="Lane_Cozinheiro" name="Cozinheiro">
${elements
  .filter((e) => e.lane === "Lane_Cozinheiro" && !e.parent)
  .map((e) => `        <semantic:flowNodeRef>${e.id}</semantic:flowNodeRef>`)
  .join("\n")}
      </semantic:lane>
      <semantic:lane id="Lane_Forno" name="Forno">
${elements
  .filter((e) => e.lane === "Lane_Forno" && !e.parent)
  .map((e) => `        <semantic:flowNodeRef>${e.id}</semantic:flowNodeRef>`)
  .join("\n")}
      </semantic:lane>
      <semantic:lane id="Lane_Fogao" name="Fogão">
${elements
  .filter((e) => e.lane === "Lane_Fogao" && !e.parent)
  .map((e) => `        <semantic:flowNodeRef>${e.id}</semantic:flowNodeRef>`)
  .join("\n")}
      </semantic:lane>
    </semantic:laneSet>
`;

function renderElements(parentFilter) {
  let block = "";
  const filtered = elements.filter(
    (e) => e.parent === parentFilter && e.type !== "dataObjectReference",
  );
  filtered.forEach((e) => {
    const inFlows = flows.filter((f) => f.target === e.id);
    const outFlows = flows.filter((f) => f.source === e.id);

    let inner = "";
    inFlows.forEach(
      (f) =>
        (inner += `      <semantic:incoming>${f.id}</semantic:incoming>\n`),
    );
    outFlows.forEach(
      (f) =>
        (inner += `      <semantic:outgoing>${f.id}</semantic:outgoing>\n`),
    );

    if (e.type === "startEvent" || e.type === "endEvent") {
      block += `    <semantic:${e.type} id="${e.id}" name="${e.name}">\n${inner}    </semantic:${e.type}>\n`;
    } else if (e.type === "intermediateCatchEvent") {
      let t = e.name.includes("15") ? "PT15M" : "PT40M";
      block += `    <semantic:${e.type} id="${e.id}" name="${e.name}">\n${inner}      <semantic:timerEventDefinition><semantic:timeDuration xsi:type="semantic:tExpression">${t}</semantic:timeDuration></semantic:timerEventDefinition>\n    </semantic:${e.type}>\n`;
    } else if (e.type === "subProcess") {
      block += `    <semantic:${e.type} id="${e.id}" name="${e.name}">\n${inner}`;
      block += renderElements(e.id);

      const childFlows = flows.filter((f) => f.parent === e.id);
      childFlows.forEach((f) => {
        if (f.name) {
          block += `      <semantic:sequenceFlow id="${f.id}" name="${f.name}" sourceRef="${f.source}" targetRef="${f.target}" />\n`;
        } else {
          block += `      <semantic:sequenceFlow id="${f.id}" sourceRef="${f.source}" targetRef="${f.target}" />\n`;
        }
      });
      block += `    </semantic:${e.type}>\n`;
    } else {
      block += `    <semantic:${e.type} id="${e.id}" name="${e.name}">\n${inner}    </semantic:${e.type}>\n`;
    }
  });
  return block;
}

xml += renderElements(undefined);

const topFlows = flows.filter((f) => !f.parent);
topFlows.forEach((f) => {
  if (f.name) {
    xml += `    <semantic:sequenceFlow id="${f.id}" name="${f.name}" sourceRef="${f.source}" targetRef="${f.target}" />\n`;
  } else {
    xml += `    <semantic:sequenceFlow id="${f.id}" sourceRef="${f.source}" targetRef="${f.target}" />\n`;
  }
});

// Add DataObject logic
xml += `    <semantic:dataObject id="DataObject_1" />\n`;
const dataRef = elements.find((e) => e.type === "dataObjectReference");
xml += `    <semantic:dataObjectReference id="${dataRef.id}" name="${dataRef.name}" dataObjectRef="DataObject_1" />\n`;
associations.forEach((a) => {
  xml += `    <semantic:association id="${a.id}" sourceRef="${a.source}" targetRef="${a.target}" />\n`;
});

xml += `  </semantic:process>

  <semantic:collaboration id="Collaboration_1">
    <semantic:participant id="Participant_Cozinha" name="Cozinha" processRef="Process_Bolo" />
  </semantic:collaboration>

  <bpmndi:BPMNDiagram id="BPMNDiagram_1">
    <bpmndi:BPMNPlane bpmnElement="Collaboration_1">
      <bpmndi:BPMNShape id="Shape_Participant" bpmnElement="Participant_Cozinha" isHorizontal="true">
        <dc:Bounds x="10" y="20" width="2100" height="680" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Shape_Lane_Cozinheiro" bpmnElement="Lane_Cozinheiro" isHorizontal="true">
        <dc:Bounds x="40" y="20" width="2070" height="280" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Shape_Lane_Forno" bpmnElement="Lane_Forno" isHorizontal="true">
        <dc:Bounds x="40" y="300" width="2070" height="200" />
      </bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Shape_Lane_Fogao" bpmnElement="Lane_Fogao" isHorizontal="true">
        <dc:Bounds x="40" y="500" width="2070" height="200" />
      </bpmndi:BPMNShape>
`;

elements.forEach((e) => {
  let colorStr = "";
  if (e.color === "green")
    colorStr =
      ' bioc:stroke="#205022" bioc:fill="#c8e6c9" color:background-color="#c8e6c9" color:border-color="#205022"';
  else if (e.color === "red")
    colorStr =
      ' bioc:stroke="#831311" bioc:fill="#ffcdd2" color:background-color="#ffcdd2" color:border-color="#831311"';
  else if (e.color === "yellow")
    colorStr =
      ' bioc:stroke="#6b3c00" bioc:fill="#ffe0b2" color:background-color="#ffe0b2" color:border-color="#6b3c00"';

  if (e.type === "subProcess") colorStr += ' isExpanded="true"';

  xml += `      <bpmndi:BPMNShape id="Shape_${e.id}" bpmnElement="${e.id}"${colorStr}>
        <dc:Bounds x="${e.x}" y="${e.y}" width="${e.w}" height="${e.h}" />
      </bpmndi:BPMNShape>\n`;
});

associations.forEach((a) => {
  const source = elements.find((e) => e.id === a.source);
  const target = elements.find((e) => e.id === a.target);

  xml += `      <bpmndi:BPMNEdge id="Edge_${a.id}" bpmnElement="${a.id}">
        <di:waypoint x="${source.x + source.w / 2}" y="${source.y + source.h}" />
        <di:waypoint x="${target.x + target.w / 2}" y="${target.y}" />
      </bpmndi:BPMNEdge>\n`;
});

flows.forEach((f) => {
  const source = elements.find((e) => e.id === f.source);
  const target = elements.find((e) => e.id === f.target);

  let sX = source.x + source.w;
  let sY = source.y + source.h / 2;
  let tX = target.x;
  let tY = target.y + target.h / 2;
  let waypoints = [];

  // Custom manual routings based on matching coordinates and names
  if (f.source === "Gateway_Todos" && f.target === "End_Cancel") {
    waypoints.push({ x: source.x + source.w / 2, y: source.y });
    waypoints.push({ x: target.x + target.w / 2, y: target.y + target.h });
  } else if (f.source === "Gateway_Ponto" && f.target === "Task_AssarMais") {
    waypoints.push({ x: source.x + source.w / 2, y: source.y + source.h });
    waypoints.push({ x: target.x + target.w / 2, y: target.y });
  } else if (f.source === "Task_AssarMais" && f.target === "Task_Furar") {
    waypoints.push({ x: source.x + source.w / 2, y: source.y });
    waypoints.push({ x: source.x + source.w / 2, y: 250 });
    waypoints.push({ x: target.x + target.w / 2, y: 250 });
    waypoints.push({ x: target.x + target.w / 2, y: target.y + target.h });
  } else {
    waypoints.push({ x: sX, y: sY });
    if (Math.abs(sY - tY) > 5) {
      let midX = sX + (tX - sX) / 2;
      // Exception for Par_Split2 down to Sub_Cobertura:
      if (f.source === "Par_Split2" && f.target === "Sub_Cobertura") midX = sX;
      if (f.source === "Sub_Forno" && f.target === "Par_Join") midX = tX;

      waypoints.push({ x: midX, y: sY });
      waypoints.push({ x: midX, y: tY });
    }
    waypoints.push({ x: tX, y: tY });
  }

  xml += `      <bpmndi:BPMNEdge id="Edge_${f.id}" bpmnElement="${f.id}">\n`;
  waypoints.forEach((wp) => {
    xml += `        <di:waypoint x="${wp.x}" y="${wp.y}" />\n`;
  });
  xml += `      </bpmndi:BPMNEdge>\n`;
});

xml += `    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</semantic:definitions>`;

fs.writeFileSync(
  "d:/Dev/Other/AppFatec/docs/bpmn-diagram/bolo_cenoura.bpmn",
  xml,
);
console.log(
  "Atualizado d:/Dev/Other/AppFatec/docs/bpmn-diagram/bolo_cenoura.bpmn",
);

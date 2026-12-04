import { describe, expect, it } from "vitest";
import { days, dayIcons } from "./days";

describe("día 4", () => {
  it("abre el juego solicitado con el emoji de carreras", () => {
    expect(days[3]).toMatchObject({ type: "racing", url: "https://luygof1.lovable.app" });
    expect(dayIcons.racing).toBe("🏎️");
  });
});

describe("día 13", () => {
  it("abre la máquina de premios independiente del resto de los días", () => {
    expect(days[12]?.type).toBe("surprisemachine");
    expect(days[11]?.type).toBe("wrapped");
    expect(days[13]?.type).toBe("photomemory");
  });
});

describe("intercambio de los días 5 y 7", () => {
  it("pone la sorpresa elegible en el día 5 y la cocina en el día 7", () => {
    expect(days[4]?.type).toBe("surprisechoice");
    expect(days[6]?.type).toBe("cooking");
    expect(days[5]?.type).toBe("photodates");
  });
});
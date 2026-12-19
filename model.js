// Pure data functions shared by the browser UI and the Node tests.
const CRM = (() => {
  const stages = [
    "New",
    "Contacted",
    "Site visit",
    "Negotiation",
    "Won",
    "Lost",
  ];
  const types = [
    "Apartment",
    "House",
    "Plot",
    "Office",
    "Hostel",
    "Hotel",
    "Retail",
    "Other",
  ];
  const deals = ["Sale", "Rental"];
  const availability = ["Available", "On hold", "Sold", "Rented"];
  const active = (lead) => !["Won", "Lost"].includes(lead.stage);
  const day = (offset = 0, date = new Date()) => {
    const d = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + offset,
      12,
    );
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
  };
  function queue(leads) {
    return leads
      .filter((l) => active(l) && l.due)
      .sort((a, b) => a.due.localeCompare(b.due));
  }
  function unlink(data, id) {
    data.properties = data.properties.filter((p) => p.id !== id);
    for (const l of data.leads) if (l.property === id) l.property = "";
  }
  function validate(input) {
    const check = (test) => {
      if (!test)
        throw Error("Invalid Nexa CRM data. Check the file and try again.");
    };
    check(
      input?.version === 1 &&
        Array.isArray(input.leads) &&
        Array.isArray(input.properties),
    );
    const ids = new Set();
    for (const [kind, rows] of [
      ["properties", input.properties],
      ["leads", input.leads],
    ]) {
      for (const row of rows) {
        const lead = kind === "leads";
        const keys = [
          "id",
          "name",
          "phone",
          "location",
          "type",
          "deal",
          "amount",
          "notes",
          ...(lead ? ["stage", "due", "property"] : ["owner", "status"]),
        ];
        check(row && Object.keys(row).length === keys.length);
        for (const key of keys) {
          check(
            typeof row[key] === "string" &&
              row[key].length <= (key === "notes" ? 2000 : 120),
          );
        }
        check(/^[a-zA-Z0-9_-]+$/.test(row.id) && !ids.has(row.id));
        check(
          row.name.trim() &&
            row.location.trim() &&
            types.includes(row.type) &&
            deals.includes(row.deal),
        );
        check(row.amount === "" || /^\d{1,12}$/.test(row.amount));
        if (lead) {
          check(
            stages.includes(row.stage) &&
              (!row.property ||
                input.properties.some((p) => p.id === row.property)),
          );
          check(
            !row.due ||
              (/^[1-9]\d{3}-\d\d-\d\d$/.test(row.due) &&
                day(0, new Date(row.due + "T12:00")) === row.due),
          );
        } else check(availability.includes(row.status));
        ids.add(row.id);
      }
    }
    return input;
  }
  function demo() {
    const properties = [
      [
        "p1",
        "Palm Court · 2 BHK",
        "Apartment",
        "Kakkanad",
        "Rental",
        "26000",
        "Available",
      ],
      [
        "p2",
        "Orchid Villa",
        "House",
        "Edappally",
        "Sale",
        "13500000",
        "Available",
      ],
      [
        "p3",
        "Harbour Square",
        "Office",
        "Kaloor",
        "Rental",
        "85000",
        "On hold",
      ],
      [
        "p4",
        "Garden Plot · 6 cents",
        "Plot",
        "Vennala",
        "Sale",
        "9600000",
        "Available",
      ],
      [
        "p5",
        "Lakeview · 3 BHK",
        "Apartment",
        "Thevara",
        "Sale",
        "8900000",
        "Available",
      ],
    ].map(([id, name, type, location, deal, amount, status]) => ({
      id,
      name,
      type,
      location,
      deal,
      amount,
      status,
      owner: "Sample owner",
      phone: "",
      notes: "",
    }));
    const leads = [
      ["Anika Paul", 0, "28000", 2, 0, "Confirm the viewing time."],
      ["Rohan Das", 1, "14000000", 3, -1, "Discuss the offer."],
      ["Neha Roy", 2, "90000", 1, 0, "Check parking needs."],
      ["Arjun Dev", 3, "10000000", 0, 1, "Share the plot layout."],
      ["Maya John", 4, "9500000", 1, 2, "Send the floor plan."],
      ["Kiran Raj", 0, "30000", 0, 3, "Confirm move-in date."],
      ["Tara Thomas", 2, "88000", 2, 5, "Review the lease term."],
      ["Ishan Rao", 1, "13000000", 5, null, "Search closed."],
    ].map(([name, index, amount, s, offset, notes], i) => {
      const { id: property, type, location, deal } = properties[index];
      return {
        id: "l" + i,
        name,
        property,
        type,
        location,
        deal,
        amount,
        stage: stages[s],
        due: offset === null ? "" : day(offset),
        notes,
        phone: "",
      };
    });
    return { version: 1, leads, properties };
  }
  return {
    day,
    queue,
    active,
    unlink,
    validate,
    demo,
    stages,
    types,
    deals,
    availability,
  };
})();
if (typeof module !== "undefined") module.exports = CRM;

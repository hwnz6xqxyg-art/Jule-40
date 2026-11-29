// Transkription des Kassenbons, Café Deichdiele, Nacht 28./29.11.2026.
// Summe aller Positionen = 2672.50 EUR (= "Gesamt" auf dem Bon).
// Zwei Zeilen sind auf dem Bon verwischt; Preise passen, Namen sind geraten (note).
// cat: food | beer | nabeer | bubbles | wine | cocktail | shot | soft | coffee
// l = Liter pro Einheit (nur wo auf dem Bon angegeben bzw. eindeutig)
window.RECEIPT = {
  venue: "Café Deichdiele",
  place: "Veringstraße, Hamburg-Wilhelmsburg",
  total: 2672.50,
  items: [
    { q: 50, p: 20.00, name: "Catering", cat: "food" },
    { q: 66, p: 4.00, name: "Crémant 0,1 l", cat: "bubbles", l: 0.1 },
    { q: 7, p: 3.60, name: "Ratsherrn Alkoholfrei", cat: "nabeer", l: 0.33 },
    { q: 2, p: 4.20, name: "Espresso doppelt", cat: "coffee" },
    { q: 16, p: 4.80, name: "Pils 0,5 l", cat: "beer", l: 0.5 },
    { q: 30, p: 4.80, name: "Zwickel 0,5 l", cat: "beer", l: 0.5 },
    { q: 27, p: 8.20, name: "Espresso Martini", cat: "cocktail" },
    { q: 22, p: 3.60, name: "Zwickel 0,3 l", cat: "beer", l: 0.3 },
    { q: 16, p: 6.40, name: "Indian Pale Ale 0,5 l", cat: "beer", l: 0.5 },
    { q: 36, p: 2.80, name: "Wasser leise 0,33 l", cat: "soft", l: 0.33 },
    { q: 12, p: 4.60, name: "Indian Pale Ale 0,3 l", cat: "beer", l: 0.3 },
    { q: 12, p: 4.20, name: "Wein weiß 0,2 l", cat: "wine", l: 0.2 },
    { q: 4, p: 4.00, name: "Ratsherrn IPA alkoholfrei", cat: "nabeer", l: 0.33 },
    { q: 2, p: 3.40, name: "Fritz-Kola zuckerfrei 0,33 l", cat: "soft", l: 0.33 },
    { q: 2, p: 8.00, name: "Gin & Tonic", cat: "cocktail" },
    { q: 5, p: 3.60, name: "Ratsherrn Hell 0,33 l", cat: "beer", l: 0.33 },
    { q: 2, p: 3.40, name: "Fritz-Limo 0,33 l", cat: "soft", l: 0.33 },
    { q: 8, p: 2.80, name: "Wasser laut 0,33 l", cat: "soft", l: 0.33 },
    { q: 3, p: 8.00, name: "London Buck", cat: "cocktail" },
    { q: 3, p: 7.00, name: "White Russian", cat: "cocktail" },
    { q: 8, p: 8.50, name: "Spritz Veneziano", cat: "cocktail" },
    { q: 2, p: 8.00, name: "Gin Basil Highball", cat: "cocktail" },
    { q: 1, p: 8.00, name: "Moscow Mule", cat: "cocktail" },
    { q: 2, p: 8.00, name: "Bourbon Highball", cat: "cocktail" },
    { q: 6, p: 8.00, name: "Dark & Stormy", cat: "cocktail" },
    { q: 3, p: 3.40, name: "Club-Mate", cat: "soft" },
    { q: 1, p: 4.60, name: "Himbeerlimonade 0,3 l", cat: "soft", l: 0.3 },
    { q: 6, p: 5.00, name: "Averna 4 cl", cat: "shot" },
    { q: 3, p: 2.90, name: "Café Crema", cat: "coffee" },
    { q: 3, p: 3.60, name: "Pils 0,3 l", cat: "beer", l: 0.3 },
    { q: 9, p: 4.40, name: "Weißweinschorle 0,2 l", cat: "wine", l: 0.2 },
    { q: 4, p: 3.40, name: "Fritz-irgendwas 0,33 l", cat: "soft", l: 0.33, note: "Name auf dem Bon verwischt" },
    { q: 1, p: 3.60, name: "Limoncello 2 cl", cat: "shot" },
    { q: 1, p: 2.60, name: "Mysteriöser Kurzer", cat: "shot", note: "Zeile auf dem Bon verwischt – Preis passt zu einem Kurzen" },
    { q: 5, p: 3.40, name: "Prosecco 0,1 l", cat: "bubbles", l: 0.1 },
    { q: 1, p: 4.60, name: "Saftschorle 0,5 l", cat: "soft", l: 0.5 },
    { q: 3, p: 6.60, name: "Prosecco auf Eis 0,2 l", cat: "bubbles", l: 0.2 },
    { q: 1, p: 2.60, name: "Obstler 2 cl", cat: "shot" },
    { q: 1, p: 8.00, name: "Mojito", cat: "cocktail" },
    { q: 1, p: 3.40, name: "Fritz-Mischmasch 0,33 l", cat: "soft", l: 0.33 },
    { q: 2, p: 3.00, name: "Frangelico 2 cl", cat: "shot" },
    { q: 5, p: 2.60, name: "Deichbruch 2 cl", cat: "shot" },
    { q: 2, p: 28.00, name: "Prosecco à 28 €", cat: "bubbles", note: "steht als 0,1 l auf dem Bon – bei 28 € vermutlich eine Flasche" },
    { q: 1, p: 3.60, name: "Pils 0,3 l (der Absacker)", cat: "beer", l: 0.3 }
  ]
};

window.CATS = {
  food:     { label: "Catering",          emoji: "🍽️", color: "var(--c-food)" },
  beer:     { label: "Bier",              emoji: "🍺", color: "var(--c-beer)" },
  nabeer:   { label: "Bier alkoholfrei",  emoji: "🫗", color: "var(--c-nabeer)" },
  bubbles:  { label: "Blubber",           emoji: "🥂", color: "var(--c-bubbles)" },
  wine:     { label: "Wein & Schorle",    emoji: "🍷", color: "var(--c-wine)" },
  cocktail: { label: "Cocktails",         emoji: "🍸", color: "var(--c-cocktail)" },
  shot:     { label: "Kurze",             emoji: "🥃", color: "var(--c-shot)" },
  soft:     { label: "Wasser & Softdrinks", emoji: "💧", color: "var(--c-soft)" },
  coffee:   { label: "Kaffee",            emoji: "☕", color: "var(--c-coffee)" }
};

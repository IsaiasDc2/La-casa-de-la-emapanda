import pathlib

root = pathlib.Path(r"C:\Users\isaia\OneDrive\Desktop\La-casa-de-la-emapanda")

def edit(rel, subs):
    p = root / rel
    t = p.read_text(encoding="utf-8")
    for old, new in subs:
        assert old in t, (rel, old[:80])
        t = t.replace(old, new)
    p.write_text(t, encoding="utf-8")
    print("ok", rel)

edit(r"src\data\restaurant.ts", [
    ("address: 'Animaná, Salta (23J3+82)'", "address: 'Animaná, Salta'"),
    ("phone: '3875038946'", "phone: '+54 387 503 8946'"),
    ("Hola, quisiera consultar por las empanadas y realizar un pedido.", "Hola, quiero consultar por las empanadas y hacer un pedido."),
])
edit(r"src\components\Catalog.tsx", [
    ("Hola, quisiera realizar un pedido de empanadas:", "Hola, quiero hacer un pedido de empanadas:"),
    ("¿Me confirman disponibilidad y precio?", "¿Me confirmás disponibilidad y precio?"),
    ("<p className=\"body-copy py-6\">Todavía no elegiste ningún sabor.</p>",
     "<p className=\"body-copy py-6\">Todavía no elegiste ningún sabor. Elegí una empanada y tocá «Pedir» para sumarla.</p>"),
    ("aria-label={`Añadir una de ${product.name}`}", "aria-label={`Agregar una de ${product.name}`}"),
])
edit(r"src\components\Journey.tsx", [
    ("<a href=\"#sabores\" className=\"button button-primary\"><ShoppingBag size={18} />Hacer mi pedido<ArrowUpRight size={16} /></a>",
     "<a href=\"#sabores\" className=\"button button-primary\"><ShoppingBag size={18} />Descubrir sabores<ArrowUpRight size={16} /></a>"),
    ("<a className=\"button button-outline\" href=\"#sabores\">Descubrir sabores</a>",
     "<a className=\"button button-outline\" href=\"#historia\">Conocé nuestra historia</a>"),
    ("podés combinar todas en una sola docena.", "podés combinar todas en un solo pedido."),
    ("Del disco <em>a la mordida.</em>", "De la preparación <em>a la mordida.</em>"),
    ("<h2>Carne o pollo. <em>Fritas o al horno.</em></h2>",
     "<h2>Cuatro formas <em>de antojarse.</em></h2>"),
])
edit(r"src\App.tsx", [
    ("Una docena al medio, una charla sin apuro y lugar para uno más.",
     "Unas empanadas al medio, una charla sin apuro y lugar para uno más."),
    ("<a href=\"#sabores\" className=\"button button-primary\"><ShoppingBag size={18} />Hacer mi pedido<ArrowUpRight size={16} /></a>",
     "<a href=\"#sabores\" className=\"button button-primary\"><ShoppingBag size={18} />Descubrir sabores<ArrowUpRight size={16} /></a>"),
])
edit(r"src\components\Story.tsx", [
    ("Cuando la masa se dora y el repulgue cruje, salen del horno.",
     "Cuando la masa se dora y el repulgue cruje, salen del horno o de la fritura."),
])
edit(r"src\components\Location.tsx", [
    ("<WhatsApp className=\"footer-social\">WhatsApp</WhatsApp>",
     "<WhatsApp className=\"footer-social\">Consultar por WhatsApp</WhatsApp>"),
])

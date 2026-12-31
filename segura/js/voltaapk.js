// O Google devolve a autorização para o site. Se quem pediu foi o app de Android, passa para a página que entrega só a ele.
if (/[#&]state=apk[0-9a-f]{24}(?:&|$)/.test(location.hash)) location.replace('../volta.html' + location.hash)

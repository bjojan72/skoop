// Det merket selv skriver om størrelse og passform på én bestemt modell og versjon.
// Lest 26. desember 2026 på merkenes egne produktsider. Hver rad har kilden og merkets egne ord.
// Reglene: bare merkets egen tekst, aldri anmeldelser eller målinger fra andre. Versjonen må stemme nøyaktig,
// for passformen endrer seg mellom versjoner. At en modell mangler her, betyr at vi ikke har lest noe om den,
// ikke at den er normal i størrelsen.
// «halv» er merkets eget råd i halve størrelser: 0,5 = gå opp en halv, -0,5 = gå ned en halv, 0 = vanlig størrelse.
// Mizuno er lest på merkets side for Australia og New Zealand, der beskrivelsen og en merkelapp ved størrelsesvelgeren
// noen ganger sier ulike ting. De radene er holdt utenfor til vi har lest den europeiske siden.
export const MODELLPASSFORM = [
  // adidas slipper ikke roboter inn. Adios Pro 4 er lest av Jan Rune på adidas.com/us; der bygger adidas rådet på returer.
  // Radene fra adidas.no er lest 26. og 27. desember 2026 av en annen assistent med nettleser. Boston 13 herre er
  // kontrollert av Jan Rune mot siden. «kjonn» står der bare den ene siden er lest, og rådet brukes da bare for det kjønnet.
  // adidas gir rådet per utgave (produktkode), ikke per modell. For Adios Pro 4 sier to utgaver «Runs small» og én «True to size».
  // Da sier vi nettopp det, og gir ikke ett tall.
  { merke: 'adidas', modell: 'Adizero Adios Pro 4', kjonn: 'dame', halv: 0.5, sitat: 'Runs small: Based on returns, we recommend you size up. (If you usually wear size 7, order 7.5)', kilde: 'https://www.adidas.com/us/adizero-adios-pro-4-running-shoes/KH7344.html' },
  { merke: 'adidas', modell: 'Adizero Adios Pro 4', halv: null, merknad: 'adidas anbefaler en halv størrelse opp på noen utgaver av denne modellen og vanlig størrelse på andre', sitat: 'Runs small: Based on returns, we recommend you size up. / True to size: We recommend ordering your usual size.', kilde: 'https://www.adidas.com/us/adizero-adios-pro-4-shoes/JR1247.html' },
  { merke: 'adidas', modell: 'Adizero SL2', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-sl2-lightstrikepro-lopesko/JQ0351.html' },
  { merke: 'adidas', modell: 'Adizero Adios Pro 5', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-adios-pro-5-lightstrikepro-running-sko/LC1624.html' },
  { merke: 'adidas', modell: 'Adizero Adios Pro 5', kjonn: 'dame', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-adios-pro-5-lightstrikepro-running-sko/LC1621.html' },
  { merke: 'adidas', modell: 'Adizero Evo SL 2', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-evo-sl-2-m-sko/LB0593.html' },
  { merke: 'adidas', modell: 'Adizero Evo SL 2', kjonn: 'dame', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-evo-sl-2-w-sko/LB0594.html' },
  { merke: 'adidas', modell: 'Adistar 5', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adistar-5-running-sko/IH7178.html' },
  { merke: 'adidas', modell: 'Adistar 5', kjonn: 'dame', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adistar-5-running-sko/KH6582.html' },
  { merke: 'adidas', modell: 'Adizero Boston 13', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-boston-13-sko/KK4238.html' },
  { merke: 'adidas', modell: 'Adizero Boston 13', kjonn: 'dame', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-boston-13-lightstrikepro-running-sko/KH8358.html' },
  { merke: 'adidas', modell: 'Terrex Agravic GTX 2', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/terrex-agravic-gtx-2-trail-running-sko/HQ5089.html' },
  { merke: 'adidas', modell: 'Terrex Agravic Speed Ultra 2', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/terrex-agravic-speed-ultra-2-trail-running-sko/KK3305.html' },
  { merke: 'adidas', modell: 'Terrex Agravic Speed Ultra 2', kjonn: 'dame', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/terrex-agravic-speed-ultra-2-trail-running-sko/KZ8661.html' },
  { merke: 'adidas', modell: 'Adizero Adios 9', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-adios-9-running-sko/JQ0776.html' },
  { merke: 'adidas', modell: 'Adizero Evo SL', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-evo-sl-lightstrikepro-running-sko/HQ9717.html' },
  { merke: 'adidas', modell: 'Supernova Prima 3', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/supernova-prima-3-running-sko/KI3182.html' },
  { merke: 'adidas', modell: 'Adistar BYD 2', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adistar-byd-2-running-sko/KH8279.html' },
  { merke: 'adidas', modell: 'Supernova Rise 3', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/supernova-rise-3-lopesko/KI9227.html' },
  { merke: 'adidas', modell: 'Adizero Takumi Sen 11', kjonn: 'herre', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-takumi-sen-11-running-sko/KI5711.html' },
  { merke: 'adidas', modell: 'Adizero Prime X3', halv: 0, sitat: 'Normal i størrelsen. Vi anbefaler at du bestiller den vanlige størrelsen din.', kilde: 'https://www.adidas.no/adizero-prime-x3-strung-sko/KI3249.html' },
  { merke: 'Nike', modell: 'Structure 26', halv: 0.5, sitat: 'Liten i størrelsen – vi anbefaler at du bestiller en halv størrelse større', kilde: 'https://www.nike.com/no/t/structure-26-lopesko-for-vei-til-herre-pFJcKv' },
  { merke: 'Nike', modell: 'Streakfly 2', halv: 0.5, sitat: 'Fits small; we recommend ordering a half size up', kilde: 'https://www.nike.com/t/streakfly-2-road-racing-shoes-I1ybhouy' },
  { merke: 'Nike', modell: 'Pegasus 42', halv: null, merknad: 'Mer plass i tåboksen og forfoten enn Pegasus 41', sitat: 'We updated the fit to give you a little extra room at the toes and forefoot compared to the 41.', kilde: 'https://www.nike.com/t/pegasus-42-mens-road-running-shoes-S1bYkOza' },
  { merke: 'On', modell: 'Cloudmonster 2', halv: -0.5, sitat: 'We recommend taking a half size down.', kilde: 'https://www.on.com/en-us/products/cloudmonster-2-m-3me1012/mens/black-frost-shoes-3ME10121197' },
  { merke: 'On', modell: 'Cloudmonster 3', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudmonster-3-m-3mg1005/mens' },
  { merke: 'On', modell: 'Cloudsurfer 2', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudsurfer-2-3mf1012/mens' },
  { merke: 'On', modell: 'Cloudrunner 3', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudrunner-3-m-3mg1007/mens' },
  { merke: 'On', modell: 'Cloudboom Strike', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudboom-strike-3me3048/mens' },
  { merke: 'On', modell: 'Cloudboom Strike 2', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudboom-strike-2-u-3ug3005/mens' },
  { merke: 'On', modell: 'Cloudultra 3', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudultra-3-m-3mf3023/mens' },
  { merke: 'On', modell: 'Cloudsurfer Max', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudsurfer-max-m-3mg1139/mens' },
  { merke: 'On', modell: 'Cloudboom Max', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudboom-max-m-3mf3031/mens' },
  { merke: 'On', modell: 'Cloudflow 5', halv: 0, sitat: 'Regular. True to size.', kilde: 'https://www.on.com/en-us/products/cloudflow-5-m-3mf1011/mens' },
];

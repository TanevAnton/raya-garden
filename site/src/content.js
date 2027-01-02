import {priceOf} from './live.js';
export const actions=['Разгледай стаите|Explore rooms|Vezi camerele','Меню и резервации|Menu and tables|Meniu și rezervări','Лятна градина|Summer garden|Grădina de vară'];
export const roomNames=['Двойна стая|Double room|Cameră dublă','Двойна стая с балкон|Double with balcony|Cameră dublă cu balcon','Апартамент с балкон|Suite with balcony|Apartament cu balcon'];
export const rooms=[['H10',18,2,89,'Спалня или две единични легла, кафе машина и гледка към парк „Света гора“.|Double or twin beds, a coffee machine and a view of Sveta Gora Park.|Pat dublu sau două paturi, aparat de cafea și vedere spre parcul Sveta Gora.'],['H13',20,2,99,'Сутрешно кафе на балкона с панорама към Велико Търново. Спалня или две единични легла.|Morning coffee on a balcony overlooking Veliko Tarnovo. Double or twin beds.|Cafea de dimineață pe balcon cu vedere spre Veliko Târnovo. Pat dublu sau două paturi.'],['H14',40,'2+2',149,'Отделен кът за почивка, балкон с гледка към града и място за семейство с две деца.|A separate sitting area, balcony with city views and space for two adults and two children.|Zonă de relaxare, balcon cu vedere la oraș și loc pentru doi adulți și doi copii.']];
// The price in every row is the one from the content editor (live.js), so it
// changes wherever it is shown.
rooms.forEach((r,i)=>Object.defineProperty(r,3,{get:()=>priceOf(i),enumerable:true}));
export const dayparts=[
 ['H00','day','Сутрин|Morning|Dimineață','Добро утро,|Good morning,|Bună dimineața,','Търново.|Tarnovo.|Târnovo.'],
 ['H03','sun','Залез|Sunset|Apus','По залез|Sunset over|Apus peste','над Търново.|Tarnovo.|Târnovo.'],
 ['H42','moon','Вечер|Evening|Seară','Светлините|The lights of|Luminile din','на Търново.|Tarnovo.|Târnovo.']
];
export const pins=['Стаи и апартаменти|Rooms and suites|Camere și apartamente','Ресторантът|The restaurant|Restaurantul','Градина и събития|Garden and events|Grădină și evenimente'];
export const gallery=[['H01','H03','H12','H13','H10','H14','H15','H16'],['R22','R24','R19','H05','R21','R20','H04'],['R23','R27','H02','H00','H06','E28','E29','E30','E31','R25']];
export const park='Парк „Света гора“|Sveta Gora Park|Parcul Sveta Gora',city='Велико Търново|Veliko Tarnovo|Veliko Târnovo';
export const occasions=['Сватба|Wedding|Nuntă','Фирмено събитие|Corporate event|Eveniment de firmă','Личен празник|Celebration|Petrecere'];
export const venues=['Ресторант|Restaurant|Restaurant','Лятна градина|Summer garden|Grădina de vară','Конферентна зала|Conference room|Sală de conferințe'];
export const addOns=['Настаняване|Accommodation|Cazare','Дегустация на вино|Wine tasting|Degustare de vin','Музикална програма|Live music|Muzică live'];
export const places=[
 ['P36',park,'Разходка под дърветата|A woodland walk|Plimbare prin pădure','Отделете време за разходка по алеите на парка до хотела. За децата има площадка, а за велосипедистите – велоалеи.|Follow the tree-lined paths next to the hotel. Families will find a playground and cyclists can join the bike paths.|Descoperiți aleile umbrite de lângă hotel. În parc găsiți un loc de joacă și piste pentru biciclete.'],
 ['P34',city,'Из стария град|Walk the old town|Prin orașul vechi','Започнете от дюкяните на Самоводската чаршия и продължете към крепостта Царевец.|Start at the craft shops of Samovodska Charshia and continue to Tsarevets Fortress.|Porniți de la atelierele de pe Samovodska Charshia și continuați spre cetatea Țareveț.'],
 ['W39','Винарна Ялово|Yalovo Winery|Crama Yalovo','Вино в старото училище|Wine at the old school|Vin la vechea școală','На 15 км от хотела, в старото училище на село Ялово, отлежават вина от местни сортове. Дегустациите са с предварителна заявка.|Visit the old school in Yalovo, 15 km away, where local varieties age in a former classroom. Tastings are by appointment.|La 15 km de hotel, vinurile din soiuri locale se maturează în fosta școală din Yalovo. Degustările se fac cu programare.']
];

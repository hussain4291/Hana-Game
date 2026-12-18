// Avatars: photo-style buddies (av/*.jpg) and emoji buddies
window.AV_LIST = ["malik","yasmin","kenji","luna","🐱","🦄","🐼","🦁","🐰","🦊","🐸","🐧"];
window.AV_NAME = {malik:"Malik", yasmin:"Yasmin", kenji:"Kenji", luna:"Luna"};
window.avHTML = function(av, size){
  size = size || 28;
  if (!av) return "";
  var s = "width:" + size + "px;height:" + size + "px;";
  if (window.AV_NAME[av]) return '<img class="av" alt="" src="av/' + av + '.jpg" style="' + s + '">';
  return '<span class="av em" style="' + s + 'font-size:' + Math.round(size * .78) + 'px;line-height:' + size + 'px">' + String(av).replace(/[<>&"]/g, "") + '</span>';
};

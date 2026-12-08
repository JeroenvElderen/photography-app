// Safe, best-effort extraction from the native picker. Never retain raw EXIF.
export type PhotoMetadata=Partial<Record<'cameraMake'|'cameraModel'|'lensModel'|'shutter'|'aperture'|'iso'|'focalLength'|'focalLength35mm'|'exposureCompensation'|'exposureMode'|'meteringMode'|'whiteBalance'|'flash'|'software'|'editingSoftware'|'dimensions'|'colorSpace',string>>;
export const metadataLabels:Record<keyof PhotoMetadata,string>={cameraMake:'Camera brand',cameraModel:'Camera model',lensModel:'Lens',shutter:'Shutter speed',aperture:'Aperture',iso:'ISO',focalLength:'Focal length',focalLength35mm:'35mm equivalent',exposureCompensation:'Exposure compensation',exposureMode:'Exposure mode',meteringMode:'Metering',whiteBalance:'White balance',flash:'Flash',software:'Recorded software',editingSoftware:'Editing software (reported)',dimensions:'Resolution',colorSpace:'Colour space'};
function str(v:unknown):string|undefined{
 if(typeof v!=='string')return;
 const s=v.replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,160);
 return s||undefined;
}
function num(v:unknown):number|undefined{
 if(Array.isArray(v)){return v.length===1?num(v[0]):undefined;}
 if(typeof v==='number')return Number.isFinite(v)?v:undefined;
 if(typeof v==='string'){
  if(!v.trim())return;
  const parts=v.trim().split('/');
  const n=parts.length===2?Number(parts[0])/Number(parts[1]):Number(v);
  return Number.isFinite(n)?n:undefined;
 }
 if(v&&typeof v==='object'&&'numerator' in v&&'denominator' in v){const n=Number(v.numerator)/Number(v.denominator);return Number.isFinite(n)?n:undefined;}
}
const fmt=(n:number)=>String(Number(n.toFixed(3)));
const positive=(n:number|undefined)=>n!==undefined&&n>0?n:undefined;
function editor(value:string|undefined){
 if(!value)return;
 const patterns:[RegExp,string][]=[[/lightroom/i,'Adobe Lightroom'],[/photoshop/i,'Adobe Photoshop'],[/capture one/i,'Capture One'],[/snapseed/i,'Snapseed'],[/darktable/i,'darktable'],[/affinity photo/i,'Affinity Photo'],[/luminar/i,'Luminar'],[/dxo|photolab/i,'DxO PhotoLab'],[/gimp/i,'GIMP'],[/rawtherapee/i,'RawTherapee'],[/vsco/i,'VSCO'],[/pixelmator/i,'Pixelmator'],[/photomator/i,'Photomator']];
 return patterns.find(([p])=>p.test(value))?.[1];
}
export function extractMetadata(exif:Record<string,unknown>|null|undefined,width:number,height:number):PhotoMetadata{
 const e=exif??{};const flat:Record<string,unknown>={...e};
 for(const k of ['{TIFF}','{Exif}','TIFF','Exif','EXIF','{XMP}','XMP']){const group=e[k];if(group&&typeof group==='object'&&!Array.isArray(group))Object.assign(flat,group);}
 const get=(...keys:string[])=>{for(const k of keys){if(flat[k]!==undefined&&flat[k]!==null)return flat[k];}return undefined;};
 const m:PhotoMetadata={};
 const put=(key:keyof PhotoMetadata,value:string|undefined)=>{if(value)m[key]=value;};
 put('cameraMake',str(get('Make','CameraMake')));put('cameraModel',str(get('Model','CameraModelName')));put('lensModel',str(get('LensModel','LensInfo','Lens')));
 const sec=positive(num(get('ExposureTime')));const apex=num(get('ShutterSpeedValue'));
 const shutter=sec??(apex===undefined?undefined:positive(2**(-apex)));
 if(shutter!==undefined)put('shutter',shutter<1?'1/'+fmt(1/shutter)+' s':fmt(shutter)+' s');
 const f=positive(num(get('FNumber')));const av=num(get('ApertureValue'));const aperture=f??(av===undefined?undefined:positive(2**(av/2)));
 if(aperture!==undefined)put('aperture','f/'+fmt(aperture));
 const iso=positive(num(get('PhotographicSensitivity','ISOSpeedRatings','ISO','ISOSpeed')));if(iso!==undefined)put('iso',fmt(iso));
 const focal=positive(num(get('FocalLength')));if(focal!==undefined)put('focalLength',fmt(focal)+' mm');
 const focal35=positive(num(get('FocalLengthIn35mmFilm','FocalLenIn35mmFilm','FocalLengthIn35mmFormat')));if(focal35!==undefined)put('focalLength35mm',fmt(focal35)+' mm');
 const bias=num(get('ExposureBiasValue','ExposureCompensation'));if(bias!==undefined)put('exposureCompensation',(bias>0?'+':'')+fmt(bias)+' EV');
 const lookup=(key:keyof PhotoMetadata,raw:unknown,values:Record<number,string>)=>{const n=num(raw);if(n!==undefined)put(key,values[n]);};
 lookup('exposureMode',get('ExposureMode'),{0:'Auto',1:'Manual',2:'Auto bracket'});
 lookup('meteringMode',get('MeteringMode'),{1:'Average',2:'Centre-weighted',3:'Spot',4:'Multi-spot',5:'Pattern',6:'Partial'});
 lookup('whiteBalance',get('WhiteBalance'),{0:'Auto',1:'Manual'});
 const flash=num(get('Flash'));if(flash!==undefined&&Number.isInteger(flash)&&flash>=0)put('flash',(flash&1)?'Fired':'Did not fire');
 lookup('colorSpace',get('ColorSpace'),{1:'sRGB',2:'Adobe RGB',65535:'Uncalibrated'});
 const software=str(get('Software'));const processor=str(get('ProcessingSoftware','CreatorTool','xmp:CreatorTool'));
 // Only publish recognised application names; arbitrary software strings may contain personal data.
 put('software',editor(software));put('editingSoftware',editor(processor)??editor(software));
 if(Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0)put('dimensions',Math.round(width)+' × '+Math.round(height));
 return m;
}
export function inferDevice(m:PhotoMetadata):'Phone'|'DSLR'|'Mirrorless'|'Other'{
 const model=m.cameraModel??'';const make=m.cameraMake??'';const combined=make+' '+model;
 if(/iphone|ipad|pixel\s?\d|galaxy|\bSM-[A-Z0-9]|oneplus|xiaomi|redmi|huawei|oppo|vivo|motorola/i.test(combined))return 'Phone';
 if(/\bNIKON\s+D\d|\bD[345678]\d{2,3}\b|\bEOS\s+(?:[1-9]\d{0,3}D|REBEL|KISS)|\bPENTAX\s+K-/i.test(combined))return 'DSLR';
 if(/\bNIKON\s+Z\s?\d|\bEOS\s+[RM]\d|\bILCE-|\bSONY\s+A[679]\d*\b|\bFUJIFILM\s+X-|\bLUMIX\s+(?:DC-)?[SG]\d|\bOM-D\b/i.test(combined))return 'Mirrorless';
 return 'Other';
}

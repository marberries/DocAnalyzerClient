export const getFileExtension=(n="")=>{const c=String(n).trim().split("?")[0];const i=c.lastIndexOf(".");return i>0&&i<c.length-1?c.slice(i+1).toLowerCase():"";};

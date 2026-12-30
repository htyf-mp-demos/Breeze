// Runs in the plugin QuickJS context only. Never change the host's RegExp.
export const BREEZE_REGEX = String.raw`
(()=>{
  'use strict';
  const Native=RegExp;
  let indices=false;
  try { indices=!!new Native('','d').exec('').indices; } catch {}
  const keys={i:'caseInsensitive',m:'multiLine',s:'dotMatchesNewLine',U:'swapGreed',x:'ignoreWhitespace',u:'unicode',R:'crlf'};
  function options(value){
    const o={unicode:true};
    if(value!=null&&typeof value!=='string'&&typeof value!=='object')throw new TypeError('BreezeRegex flags/options must be a string or object');
    const flags=typeof value==='string'?value:value?.flags;
    if(typeof flags==='string')for(const f of flags){
      if(!keys[f])throw Error("unsupported BreezeRegex flag: '"+f+"'");
      o[keys[f]]=true;
    }
    for(const k of [...Object.values(keys),'octal'])if(typeof value?.[k]==='boolean')o[k]=value[k];
    for(const k of ['sizeLimit','dfaSizeLimit','nestLimit'])if(typeof value?.[k]==='number'){
      const limit=value[k];
      if(!Number.isFinite(limit)||limit<0||k==='nestLimit'&&limit>4294967295)throw RangeError(k+' must be a non-negative finite number');
      o[k]=Math.floor(limit);
    }
    return o;
  }
  function compile(pattern,opts){
    let source='',inside=false,depth=0,groups=0;
    const names=[undefined],slots=[0];
    const o={...opts};
    pattern=pattern.replace(/^\(\?([imsUxuR]+)\)/,(_,flags)=>{for(const f of flags)o[keys[f]]=true;return '';});
    if(o.sizeLimit!=null&&pattern.length>o.sizeLimit)throw Error('compiled pattern exceeds sizeLimit');
    for(let i=0;i<pattern.length;i++){
      const c=pattern[i];
      if(o.ignoreWhitespace&&/\s/.test(c))continue;
      if(o.ignoreWhitespace&&c==='#'){while(i+1<pattern.length&&pattern[i+1]!=='\n')i++;continue;}
      if(c==='\\'){
        const esc=pattern[++i];
        if(!esc)throw Error('incomplete escape');
        if(/[0-9]/.test(esc)){
          if(!o.octal||!/[0-7]/.test(esc))throw Error('backreferences are not supported');
          const oct=pattern.slice(i).match(/^[0-7]{1,3}/)[0];
          source+='\\u'+parseInt(oct,8).toString(16).padStart(4,'0');i+=oct.length-1;continue;
        }
        if(esc==='k')throw Error('backreferences are not supported');
        if(esc==='A')source+='(?<![\\s\\S])';
        else if(esc==='z')source+='(?![\\s\\S])';
        else if(esc==='a')source+='\\x07';
        else if(esc==='v')source+='\\x0b';
        else if((esc==='p'||esc==='P')&&pattern[i+1]==='{'){
          const end=pattern.indexOf('}',i+2);
          if(end<0)throw Error('unclosed Unicode class');
          const name=pattern.slice(i+2,end);
          let p=name;
          try{new Native('\\p{'+name+'}','u');}catch{p='Script='+name;}
          source+='\\'+esc+'{'+p+'}';i=end;
        }
        else if(o.unicode&&/[dD]/.test(esc))source+=esc==='d'?'\\p{Nd}':'\\P{Nd}';
        else if(o.unicode&&esc==='w')source+=inside?'\\p{L}\\p{M}\\p{Nd}\\p{Pc}\\u200C\\u200D':'[\\p{L}\\p{M}\\p{Nd}\\p{Pc}\\u200C\\u200D]';
        else if(o.unicode&&esc==='W'&&!inside)source+='[^\\p{L}\\p{M}\\p{Nd}\\p{Pc}\\u200C\\u200D]';
        else if(esc==='#'||esc==='&'||esc==='~'||esc==='-'&&!inside||/\s/.test(esc))source+='\\u'+esc.charCodeAt(0).toString(16).padStart(4,'0');
        else source+='\\'+esc;
        continue;
      }
      if(c==='[')inside=true;
      if(inside){source+=c;if(c===']')inside=false;continue;}
      if(c==='('){
        if(++depth>(o.nestLimit??250))throw Error('nest limit exceeded');
        if(pattern.startsWith('(?:',i)){source+='(?:';i+=2;continue;}
        let name;
        if(pattern[i+1]==='?'){
          const m=pattern.slice(i).match(/^\(\?P?<([A-Za-z_][A-Za-z0-9_.\[\]]*)>/);
          if(!m)throw Error('unsupported group or look-around');
          name=m[1];if(names.includes(name))throw Error('duplicate capture name');i+=m[0].length-1;
        }
        names.push(name);slots.push(++groups);source+='(';
        // Engines without match indices use the remaining suffix to locate the group.
        if(!indices){source+='(?=([\\s\\S]*))';groups++;}
        continue;
      }
      if(c===')')depth--;
      if(c==='.'&&!o.dotMatchesNewLine){source+=o.crlf?'[^\\r\\n]':'[^\\n]';continue;}
      if(o.multiLine&&(c==='^'||c==='$')){
        source+=c==='^'?(o.crlf?'(?:^|(?<=\\n)|(?<=\\r)(?!\\n))':'(?:^|(?<=\\n))'):(o.crlf?'(?:$|(?=\\r)|(?<!\\r)(?=\\n))':'(?:$|(?=\\n))');
        continue;
      }
      if(o.swapGreed&&'*+?{'.includes(c)){
        const q=pattern.slice(i).match(/^(?:[?*+]|\{\d+(?:,\d*)?\})(\??)/);
        if(q){source+=q[1]?q[0].slice(0,-1):q[0]+'?';i+=q[0].length-1;continue;}
      }
      source+=c;
    }
    const flags='g'+(indices?'d':'')+(o.unicode?'u':'')+(o.caseInsensitive?'i':'')+(o.dotMatchesNewLine?'s':'');
    return {re:new Native(source,flags),names,slots};
  }
  function offset(text,start){
    if(!Number.isSafeInteger(start)||start<0||start>text.length)throw RangeError('start index '+start+' is out of bounds for string length '+text.length);
    if(start>0&&/[\uD800-\uDBFF]/.test(text[start-1])&&/[\uDC00-\uDFFF]/.test(text[start]))throw RangeError('start index '+start+' splits a UTF-16 surrogate pair');
  }
  function span(text,start){return {text,start,end:start+text.length};}
  function result(data,m,capture){
    const full=span(m[0],m.index);
    if(!capture)return full;
    const groups=data.slots.map(slot=>m[slot]),named={};
    const spans=groups.map((text,i)=>{
      if(text===undefined)return undefined;
      const name=data.names[i];
      if(name)Object.defineProperty(named,name,{value:text,enumerable:true,writable:true,configurable:true});
      if(!i)return full;
      const slot=data.slots[i];
      return span(text,indices?m.indices[slot][0]:m.input.length-m[slot+1].length);
    });
    return {...full,groups,spans,named};
  }
  const state=new WeakMap();
  function *matches(self,text,start,capture){
    offset(text,start);
    const data=state.get(self),re=new Native(data.re.source,data.re.flags);
    re.lastIndex=start;
    let m,previous=-1;
    while((m=re.exec(text))){
      const end=re.lastIndex;
      if(m[0].length||m.index!==previous)yield result(data,m,capture);
      if(!m[0].length)re.lastIndex+=text.codePointAt(m.index)>65535?2:1;
      previous=end;
    }
  }
  class BreezeRegex{
    constructor(pattern,value){
      const o=options(value);
      let compiled;
      try{compiled=compile(pattern,o);}catch(error){throw Error('BreezeRegex compile error: '+error.message);}
      state.set(this,{...compiled,pattern,flags:Object.keys(keys).filter(f=>o[keys[f]]).join('')});
    }
    get flags(){return state.get(this).flags;}
    get pattern(){return state.get(this).pattern;}
    get captureNames(){return state.get(this).names.slice();}
    get captureLen(){return state.get(this).names.length;}
    toString(){return this.pattern;}
    isMatch(text){return this.isMatchAt(text,0);}
    isMatchAt(text,start){return !!this.findAt(text,start);}
    find(text){return this.findAt(text,0);}
    findAt(text,start){return matches(this,text,start,false).next().value;}
    findAll(text){return Array.from(matches(this,text,0,false));}
    captures(text){return this.capturesAt(text,0);}
    capturesAt(text,start){return matches(this,text,start,true).next().value;}
    capturesAll(text){return Array.from(matches(this,text,0,true));}
    replace(text,replacement){return this.replacen(text,1,replacement);}
    replaceAll(text,replacement){return this.replacen(text,0,replacement);}
    replacen(text,limit,replacement){
      if(typeof replacement!=='string'&&typeof replacement!=='function')throw TypeError('replacement must be a string or function');
      if(!Number.isSafeInteger(limit)||limit<0)throw RangeError('invalid replacement limit');
      let last=0,count=0,out='';
      for(const caps of matches(this,text,0,true)){
        const part=typeof replacement==='function'?replacement(caps):replacement.replace(/\$(?:\$|\{([^}]*)\}|([A-Za-z0-9_]+))/g,(token,a,b)=>{
          if(token==='$$')return '$';
          const name=a??b;
          if(/^\d+$/.test(name))return caps.groups[Number(name)]??'';
          return Object.prototype.hasOwnProperty.call(caps.named,name)?caps.named[name]:'';
        });
        if(typeof part!=='string')throw TypeError('replacement callback must return a string');
        out+=text.slice(last,caps.start)+part;last=caps.end;
        if(++count===limit)break;
      }
      return out+text.slice(last);
    }
    split(text,limit){
      if(limit!=null&&(!Number.isSafeInteger(limit)||limit<0))throw RangeError('invalid split limit');
      if(limit===0)return [];
      if(limit===1)return [text];
      const out=[];let last=0;
      for(const m of matches(this,text,0,false)){
        out.push(text.slice(last,m.start));last=m.end;
        if(out.length===limit-1)break;
      }
      return out.concat(text.slice(last));
    }
    static escape(text){return text.replace(/[\\.+*?()|[\]{}^$#&~\-]/g,'\\$&');}
    static compile(pattern,options){return new BreezeRegex(pattern,options);}
    static split(pattern,text,limit,options){return new BreezeRegex(pattern,options).split(text,limit);}
    static replace(pattern,text,replacement,options){return new BreezeRegex(pattern,options).replace(text,replacement);}
    static replaceAll(pattern,text,replacement,options){return new BreezeRegex(pattern,options).replaceAll(text,replacement);}
  }
  for(const name of ['isMatch','find','findAll','captures','capturesAll']){
    BreezeRegex[name]=(pattern,text,options)=>new BreezeRegex(pattern,options)[name](text);
  }
  globalThis.BreezeRegex=BreezeRegex;
})();
`;

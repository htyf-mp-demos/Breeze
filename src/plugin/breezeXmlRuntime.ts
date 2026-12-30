// Read-only XML tree for the isolated plugin realm. Source ranges are kept in
// UTF-16 for slicing and converted to UTF-8 only when exposing node.position.
export const BREEZE_XML = String.raw`
(()=>{
  'use strict';
  const XML='http://www.w3.org/XML/1998/namespace';
  const XMLNS='http://www.w3.org/2000/xmlns/';
  const entities=new Map([['amp','&'],['lt','<'],['gt','>'],['quot','"'],['apos',"'"]]);
  const reverse=new Map([...entities].map(([key,value])=>[value,'&'+key+';']));
  function escape(text){return text.replace(/[<>&"']/g,ch=>reverse.get(ch));}
  function entity(name){
    if(entities.has(name))return entities.get(name);
    if(!/^#(?:[xX][\da-fA-F]+|\d+)$/.test(name))return;
    const value=name[1].toLowerCase()==='x'?parseInt(name.slice(2),16):Number(name.slice(1));
    if(value<=0x10ffff&&(value<0xd800||value>0xdfff))return String.fromCodePoint(value);
  }
  function unescape(text){return text.replace(/&([^;&]*);/g,(raw,name)=>entity(name)??raw);}
  function bad(reason){throw Error('XML parse error: '+reason);}
  function invalid(path){throw Error("invalid XML path '"+path+"'");}
  function pathSearch(start,path){
    const value=path.trim();
    if(!value)throw Error('XML path must not be empty');
    const absolute=value[0]==='/'&&value[1]!=='/';
    let current=[absolute?info.get(start).doc.documentNode:start],pos=0;
    while(pos<value.length){
      const descendant=value.startsWith('//',pos);
      if(descendant)pos+=2;else if(value[pos]==='/')pos++;
      const begin=pos;
      while(pos<value.length&&value[pos]!=='/'&&value[pos]!=='[')pos++;
      const tag=value.slice(begin,pos).trim();
      if(!tag||tag.includes(']'))invalid(path);
      const preds=[];
      while(value[pos]==='['){
        const pred=/^\[\s*@([^\s=\]]+)\s*(?:=\s*(?:"([^"]*)"|'([^']*)')\s*)?\]/.exec(value.slice(pos));
        if(!pred)invalid(path);
        preds.push([pred[1],pred[2]??pred[3]]);pos+=pred[0].length;
      }
      if(pos<value.length&&value[pos]!=='/')invalid(path);
      const found=new Set();
      for(const node of current){
        for(const candidate of descendant?node.descendants:node.children){
          if(candidate.hasTagName(tag)&&preds.every(([k,v])=>v===undefined?candidate.hasAttr(k):candidate.attr(k)===v))found.add(candidate);
        }
      }
      current=[...found];
    }
    return current;
  }
  const info=new WeakMap();
  function adjacent(node,step,elements){
    const d=info.get(node);
    if(!d.parent)return;
    const list=info.get(d.parent).kids;
    for(let i=d.offset+step;i>=0&&i<list.length;i+=step)if(!elements||list[i].isElement)return list[i];
  }
  function *walk(node){
    const d=info.get(node);
    for(let i=d.id+1;i<d.after;i++)yield d.doc.nodes[i];
  }
  function textOf(node,own){
    if(node.isText)return info.get(node).content;
    let out='';
    for(const n of own?info.get(node).kids:walk(node))if(n.isText)out+=info.get(n).content;
    return out;
  }
  class XmlNode{
    constructor(d){info.set(this,d);}
    get id(){return info.get(this).id;}
    equals(other){return this===other;}
    get nodeType(){return info.get(this).kind;}
    get isRoot(){return this.nodeType==='root';}
    get isElement(){return this.nodeType==='element';}
    get isText(){return this.nodeType==='text';}
    get isComment(){return this.nodeType==='comment';}
    get isPi(){return this.nodeType==='pi';}
    get position(){
      const d=info.get(this);
      return {row:d.row,col:d.col,byteStart:d.byteStart,byteEnd:d.byteEnd};
    }
    get tag(){return info.get(this).tag??'';}
    get namespace(){return info.get(this).namespace;}
    hasTagName(name,namespace){return this.isElement&&(name==='*'||this.tag===name)&&(namespace==null||this.namespace===namespace);}
    lookupNamespaceUri(prefix){return prefix==='xml'?XML:info.get(this).ns.get(prefix??'')||undefined;}
    lookupPrefix(uri){
      if(uri===XML)return 'xml';
      for(const [key,value] of info.get(this).ns)if(value===uri&&key)return key;
    }
    get namespaces(){return [...info.get(this).ns].map(([name,uri])=>name?{name,uri}:{uri});}
    get pi(){const pi=info.get(this).pi;return pi&&{...pi};}
    get text(){return this.rawText.trim();}
    get rawText(){return textOf(this,false);}
    get ownText(){return this.rawOwnText.trim();}
    get rawOwnText(){return textOf(this,true);}
    childText(tag,ns){return this.child(tag,ns)?.text;}
    childAttr(tag,attr,ns){return this.child(tag,ns)?.attr(attr);}
    get outerXml(){const d=info.get(this);return d.doc.input.slice(d.start,d.end);}
    get innerXml(){
      if(this.isRoot)return this.outerXml;
      const d=info.get(this);
      return this.isElement?d.doc.input.slice(d.inner,d.close):'';
    }
    attr(name,ns){return info.get(this).attrs.find(a=>a.name===name&&a.namespace===(ns??undefined))?.value;}
    hasAttr(name,ns){return this.attr(name,ns)!==undefined;}
    get attrs(){return Object.fromEntries(info.get(this).attrs.map(a=>[a.name,a.value]));}
    get attrList(){return info.get(this).attrs.map(a=>({...a}));}
    get parent(){const p=this.parentNode;return p?.isElement?p:undefined;}
    get parentNode(){return info.get(this).parent;}
    get ancestors(){const out=[];for(let p=this.parent;p;p=p.parent)out.push(p);return out;}
    get childNodes(){return info.get(this).kids.slice();}
    get children(){return info.get(this).kids.filter(n=>n.isElement);}
    get hasChildren(){return info.get(this).kids.some(n=>n.isElement);}
    get firstChild(){return info.get(this).kids.find(n=>n.isElement);}
    get lastChild(){const c=this.children;return c[c.length-1];}
    get prevSibling(){return adjacent(this,-1,true);}
    get nextSibling(){return adjacent(this,1,true);}
    get prevSiblingNode(){return adjacent(this,-1,false);}
    get nextSiblingNode(){return adjacent(this,1,false);}
    get siblings(){return this.parentNode?.children.filter(n=>n!==this)??[];}
    get index(){return this.parentNode?.children.indexOf(this)??-1;}
    get descendants(){return this.descendantNodes.filter(n=>n.isElement);}
    get descendantNodes(){return Array.from(walk(this));}
    child(name,ns){return info.get(this).kids.find(n=>n.hasTagName(name,ns));}
    childrenByTag(name,ns){return this.children.filter(n=>n.hasTagName(name,ns));}
    find(name,ns){for(const n of walk(this))if(n.hasTagName(name,ns))return n;}
    findAll(name,ns){return this.descendants.filter(n=>n.hasTagName(name,ns));}
    findByAttr(name,value,ns){return this.findAllByAttr(name,value,ns)[0];}
    findAllByAttr(name,value,ns){return this.descendants.filter(n=>value==null?n.hasAttr(name,ns):n.attr(name,ns)===value);}
    closest(name,ns){for(let n=this;n;n=n.parent)if(n.hasTagName(name,ns))return n;}
    findPath(path){return this.findAllPath(path)[0];}
    findAllPath(path){return pathSearch(this,path);}
    toString(){return this.outerXml;}
  }
  class XmlDocument{
    constructor(input){this.input=input;this.nodes=[];}
    get documentNode(){return this.nodes[0];}
    get root(){return this.documentNode.firstChild;}
    get nodeCount(){return this.nodes.length;}
    getElementById(id){return this.nodes.find(n=>n.isElement&&(n.attr('id')===id||n.attr('id',XML)===id));}
    find(tag,ns){return this.documentNode.find(tag,ns);}
    findAll(tag,ns){return this.documentNode.findAll(tag,ns);}
    findPath(path){return this.documentNode.findPath(path);}
    findAllPath(path){return this.documentNode.findAllPath(path);}
    toString(){return this.input;}
  }
  function parse(input,opts){
    if(typeof input!=='string')throw TypeError('XML input must be a string');
    if(opts!=null&&typeof opts!=='object')throw TypeError('BreezeXml parse options must be an object');
    const limit=typeof opts?.nodesLimit==='number'?Math.floor(opts.nodesLimit):4294967295;
    if(!Number.isFinite(limit)||limit<0||limit>4294967295)throw RangeError('nodesLimit must be a non-negative integer within u32 range');
    const illegal=/[\0-\x08\x0B\x0C\x0E-\x1F\uD800-\uDFFF\uFFFE\uFFFF]/u;
    if(illegal.test(input))bad('invalid XML character');
    const doc=new XmlDocument(input),stack=[],custom=new Map();
    let pos=0,bytes=0,row=1,col=1,rootSeen=false,dtd=false,expanded=0;
    function advance(end){
      while(pos<end){
        const c=input.codePointAt(pos);
        pos+=c>65535?2:1;
        bytes+=c<128?1:c<2048?2:c<65536?3:4;
        if(c===10){row++;col=1;}else col++;
      }
    }
    function append(kind,extra={}){
      if(doc.nodes.length>=limit)bad('node limit exceeded');
      const parent=stack[stack.length-1],p=parent&&info.get(parent);
      const data={doc,kind,id:doc.nodes.length,parent,offset:p?.kids.length??0,kids:[],attrs:[],ns:p?.ns??new Map(),row,col,start:pos,byteStart:bytes,...extra};
      const n=new XmlNode(data);doc.nodes.push(n);if(p)p.kids.push(n);
      return n;
    }
    function finish(n,end){
      advance(end);
      Object.assign(info.get(n),{end:pos,byteEnd:bytes,after:doc.nodes.length});
    }
    function decode(text,depth=0){
      if(depth>10)bad('entity nesting limit');
      if(!text.includes('&'))return text;
      return text.replace(/&([^;&<\s]*);|&/g,(_,name)=>{
        if(!name)bad('invalid reference');
        let value=entity(name);
        if(value===undefined&&custom.has(name)){
          if(++expanded>255)bad('entity expansion limit');
          value=decode(custom.get(name),depth+1);
        }
        if(value===undefined||illegal.test(value))bad('invalid reference '+name);
        return value;
      });
    }
    function addText(content,end){
      const p=info.get(stack[stack.length-1]),prev=p.kids[p.kids.length-1];
      if(prev?.isText){info.get(prev).content+=content;finish(prev,end);}
      else finish(append('text',{content}),end);
    }
    const names=/[A-Za-z_\p{L}][\p{L}\p{M}\p{N}_.\u00B7-]*(?::[A-Za-z_\p{L}][\p{L}\p{M}\p{N}_.\u00B7-]*)?/uy;
    function nameAt(index){
      names.lastIndex=index;
      const match=names.exec(input);
      if(!match)bad('expected name at '+index);
      return match[0];
    }
    function skip(index){while(index<input.length&&/[\t\n\r ]/.test(input[index]))index++;return index;}
    function endOf(marker,from){const at=input.indexOf(marker,from);if(at<0)bad('expected '+marker);return at;}
    function local(name,ns,attr=false){
      const i=name.indexOf(':');
      if(i<0)return {name,namespace:attr?undefined:ns.get('')||undefined};
      const prefix=name.slice(0,i),uri=prefix==='xml'?XML:ns.get(prefix);
      if(!uri)bad('unbound namespace prefix '+prefix);
      return {name:name.slice(i+1),namespace:uri};
    }
    function startElement(){
      if(stack.length===1){if(rootSeen)bad('multiple roots');rootSeen=true;}
      const qname=nameAt(pos+1);
      const attrs=[],seen=new Set(),parent=info.get(stack[stack.length-1]);
      let i=pos+1+qname.length,ns=parent.ns;
      while(i<input.length){
        const a=skip(i);
        if(input[a]==='>'||input.startsWith('/>',a)){i=a;break;}
        if(a===i)bad('expected space before attribute');
        const key=nameAt(a);
        if(seen.has(key))bad('duplicate attribute');seen.add(key);
        i=skip(a+key.length);if(input[i]!=='=')bad('expected =');
        i=skip(i+1);const quote=input[i];
        if(quote!=='"'&&quote!=="'")bad('attribute must be quoted');
        const end=endOf(quote,i+1),raw=input.slice(i+1,end);
        if(raw.includes('<'))bad('invalid attribute');
        const value=decode(raw.replace(/\r\n|[\n\r\t]/g,' '));
        i=end+1;
        if(key==='xmlns'||key.startsWith('xmlns:')){
          if(ns===parent.ns)ns=new Map(ns);
          const prefix=key==='xmlns'?'':key.slice(6);
          if(prefix==='xmlns'||value===XMLNS||(prefix==='xml')!==(value===XML)||prefix&&!value)bad('invalid namespace');
          ns.set(prefix,value);
        }else attrs.push({key,value});
      }
      if(i>=input.length)bad('unclosed element');
      const resolved=local(qname,ns),attributes=[],expandedKeys=new Set();
      for(const {key,value} of attrs){
        const {name,namespace}=local(key,ns,true),id=(namespace??'')+'\0'+name;
        if(expandedKeys.has(id))bad('duplicate expanded attribute');
        expandedKeys.add(id);attributes.push(namespace?{name,namespace,value}:{name,value});
      }
      const empty=input[i]==='/',end=i+(empty?2:1);
      const n=append('element',{qname,tag:resolved.name,namespace:resolved.namespace,attrs:attributes,ns,inner:end,close:end});
      if(empty)finish(n,end);
      else {stack.push(n);advance(end);}
    }
    function doctype(){
      if(opts?.allowDtd!==true||dtd||rootSeen)bad('DTD disabled or misplaced');
      dtd=true;
      let i=skip(pos+9);
      i=skip(i+nameAt(i).length);
      // Only local text entities. No external subsets or filesystem access.
      if(input[i]==='['){
        i=skip(i+1);
        while(input[i]!==']'){
          const match=/^<!ENTITY\s+([:\w.-]+)\s+(?:"([^"<]*)"|'([^'<]*)')\s*>/.exec(input.slice(i));
          if(!match)bad('unsupported DTD declaration');
          custom.set(match[1],match[2]??match[3]);i=skip(i+match[0].length);
        }
        i=skip(i+1);
      }
      if(input[i]!=='>')bad('external DTD is not supported');
      advance(i+1);
    }
    stack.push(append('root'));
    if(input.charCodeAt(0)===0xfeff)advance(1);
    const beginning=pos;
    while(pos<input.length){
      if(input[pos]!=='<'){
        const at=input.indexOf('<',pos),end=at<0?input.length:at;
        const raw=input.slice(pos,end);
        if(stack.length===1){if(/[^\r\n\t ]/.test(raw))bad('text outside root');advance(end);}
        else {if(raw.includes(']]>'))bad('unexpected CDATA end');addText(decode(raw.replace(/\r\n?/g,'\n')),end);}
      }else if(input.startsWith('<!--',pos)){
        const end=endOf('--',pos+4);
        if(input[end+2]!=='>')bad('invalid comment');
        finish(append('comment'),end+3);
      }else if(input.startsWith('<![CDATA[',pos)){
        if(stack.length===1)bad('CDATA outside root');
        const end=endOf(']]>',pos+9);addText(input.slice(pos+9,end).replace(/\r\n?/g,'\n'),end+3);
      }else if(input.startsWith('<?',pos)){
        const target=nameAt(pos+2),end=endOf('?>',pos+2+target.length);
        const rest=input.slice(pos+2+target.length,end);
        if(rest&&!/^\s/.test(rest))bad('invalid processing instruction');
        if(target.toLowerCase()==='xml'){
          if(pos!==beginning||target!=='xml'||!/^\s+version\s*=\s*(?:"1\.[01]"|'1\.[01]')/.test(rest))bad('invalid XML declaration');
          advance(end+2);
        }else{
          const value=rest.trimStart();finish(append('pi',{pi:value?{target,value}:{target}}),end+2);
        }
      }else if(input.startsWith('<!DOCTYPE',pos))doctype();
      else if(input.startsWith('</',pos)){
        const name=nameAt(pos+2),end=skip(pos+2+name.length);
        if(input[end]!=='>'||stack.length===1)bad('invalid closing tag');
        const n=stack.pop(),d=info.get(n);
        if(name!==d.qname)bad('mismatched closing tag');
        d.close=pos;finish(n,end+1);
      }else startElement();
    }
    if(!rootSeen||stack.length!==1)bad('missing root or unclosed element');
    finish(stack[0],input.length);
    Object.freeze(doc.nodes);return Object.freeze(doc);
  }
  globalThis.BreezeXml={parse,parseRoot:(xml,options)=>parse(xml,options).root,escape,unescape};
})();
`;

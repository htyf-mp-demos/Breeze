/** 源版详细列表每列至少 340 点，列间距 10 点，最多四列。 */
export function searchDetailColumns(contentWidth:number):number{
 return Math.max(1,Math.min(4,Math.floor((contentWidth+10)/350)));
}

/** 与 UnifiedComicListItem 的作者和次要信息映射保持一致。 */
export function searchDetailText(item:Record<string,unknown>):{author:string;pills:string[]}{
 const metadata=Array.isArray(item.metadata)?item.metadata.filter((value):value is Record<string,unknown>=>!!value&&typeof value==='object'&&!Array.isArray(value)):[];
 const values=(entry:Record<string,unknown>)=>(Array.isArray(entry.value)?entry.value:[]).map(value=>value&&typeof value==='object'&&!Array.isArray(value)?String((value as Record<string,unknown>).name??''):String(value??'')).join(' / ').trim();
 const subtitle=String(item.subtitle??'').trim();
 const author=subtitle||values(metadata.find(entry=>entry.type==='author')??{});
 const pills:string[]=[];
 for(const entry of metadata){if(entry.type==='author')continue;const value=values(entry);if(!value)continue;const label=String(entry.name??'').trim()||String(entry.type??'');pills.push(`${label}: ${value}`);if(pills.length===2)break;}
 return {author,pills};
}

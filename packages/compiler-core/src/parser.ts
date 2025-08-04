import { NodeTypes } from "./ast";

function createParseContext(content) {
  return {
    originalSource: content,
    source: content,
    line: 1,
    column: 1,
    offset: 0,
  };
}

function isEnd(context) {
  const c = context.source;
  if (c.startsWith("</")) {
    return true;
  }
  return !c;
}

function advanceBy(context, endIndex) {
  let c = context.source;
  context.source = c.slice(endIndex);
}

function parseTextData(context, endIndex) {
  const content = context.source.slice(0, endIndex);
  advanceBy(context, endIndex);
  return content;
}

const parseText = (context) => {
  let tokens = ["<", "{{"];

  let endIndex = context.source.length;

  for (let i = 0; i < tokens.length; i++) {
    const index = context.source.indexOf(tokens[i], 1);
    if (index !== -1 && endIndex > index) {
      endIndex = index;
    }
  }
  let content = parseTextData(context, endIndex);
  return {
    type: NodeTypes.TEXT,
    content,
  };
};

const advanceSpance = (context) => {
  const match = /^[ \t\r\n]+/.exec(context.source);

  if (match) {
    advanceBy(context, match[0].length);
  }
};

function getCursor(context) {
  const { column, line, offset } = context;
  return { column, line, offset };
}

function getSelection(context, start, end) {
  end = end || getCursor(context);
  return {
    start,
    end,
    source: context.originalSource.slice(start.offset, end.offset),
  };
}

function parseAttributeValue(context) {
  let quote = context.source[0];

  const isQuote = quote === "'" || quote === '"';
  let content;
  if (isQuote) {
    advanceBy(context, 1);
    const endIndex = context.source.indexOf(quote, 1);
    content = parseTextData(context, endIndex);
    advanceBy(context, 1);
  } else {
    content = context.source.match(/([^ \t\r\n/>])+/)[1];
    advanceBy(context, content.length);
    advanceSpance(context);
  }
  return content;
}

function parseAttribute(context) {
  const start = getCursor(context);

  let match = /^[^\t\r\n\f />][^\t\r\n\f />=]*/.exec(context.source);

  const name = match[0];
  advanceBy(context, name.length);

  let value;
  if (/^[\t\r\n\f ]*=/.test(context.source)) {
    advanceSpance(context);
    advanceBy(context, 1);
    advanceSpance(context);

    value = parseAttributeValue(context);
  }
  let loc = getSelection(context, start);
  return {
    type: NodeTypes.ATTRIBUTE,
    name,
    value: {
      type: NodeTypes.TEXT,
      content: value,
      loc,
    },
  };
}

function parseAttributes(context) {
  const props = [];

  while (context.source.length > 0 && !context.source.startsWith(">")) {
    props.push(parseAttribute(context));
    advanceSpance(context);
  }
  return props;
}
function parseTag(context) {
  const start = getCursor(context);
  const match = /^<\/?([a-z][^ \t\r\n/>]*)/.exec(context.source);
  const tag = match[1];

  advanceBy(context, match[0].length);

  advanceSpance(context);

  let props = parseAttributes(context);

  const isSelfClosing = context.source.startsWith("/>");

  advanceBy(context, isSelfClosing ? 2 : 1);
  return {
    type: NodeTypes.ELEMENT,
    tag,
    isSelfClosing,
    props,
    loc: getSelection(context, start), // 开头标签解析后的信息
  };
}

const parseElement = (context) => {
  const ele = parseTag(context);

  const children = parseChildren(context);

  if (context.source.startsWith("</")) {
    parseTag(context);
  }

  (ele as any).children = children;
  (ele as any).loc = getSelection(context, ele.loc.start);

  return ele;
};

function parseChildren(context) {
  const nodes = [];
  while (!isEnd(context)) {
    const c = context.source;
    let node;

    if (c.startsWith("{{")) {
    } else if (c[0] === "<") {
      node = parseElement(context);
    } else {
      node = parseText(context);
    }

    nodes.push(node);
  }

  for (let i = 0; i < nodes.length; i++) {
    let node = nodes[i];

    if (node.type === NodeTypes.TEXT) {
      // 如果是空白字符的节点  清空
      if (!/[^\t\r\n\f ]/.test(node.content)) {
        nodes[i] = null;
      } else {
        node.content = node.content.replace(/[\t\r\n\f ]+/g, " ");
      }
    }
  }

  return nodes.filter((item) => Boolean(item));
}

function createRoot(children) {
  return {
    type: NodeTypes.ROOT,
    children,
  };
}

function parse(template) {
  const context = createParseContext(template);
  return createRoot(parseChildren(context));
}

export { parse };

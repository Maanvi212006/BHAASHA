function lexer(input) {
    const tokens = [];
    let cursor = 0;
    
    while (cursor < input.length) {
        let char = input[cursor];
        
        if (/\s/.test(char)) {
            cursor++;
            continue;
        }

        else if (char === '"' || char === "'") {
            const quoteType = char;
            let str = '';
            cursor++; 

            while (cursor < input.length && input[cursor] !== quoteType) {
                 str += input[cursor++];
            }

            cursor++; 

            tokens.push({ type: 'STRING', value: str });
            continue;
        }


        else if (/[a-zA-Z]/.test(char)) {
            let word = '';

            while (/[a-zA-Z]/.test(char)) {
                word = word + char;
                char = input[++cursor];
            }

            if (word === 'let' || word === 'print') {
                tokens.push({ type: 'KEYWORD', value: word });
            } else {
                tokens.push({ type: 'VARIABLE', value: word });
            }
            continue;
        }

        else if (/[0-9]/.test(char)) {
            let num = '';

            while (/[0-9]/.test(char)) {
                num = num + char;
                char = input[++cursor];
            }

            tokens.push({ type: 'NUMBER', value: parseInt(num) });
            continue;
        }

        else if (/[\+\-\*\/\=]/.test(char)) {
            tokens.push({ type: 'OPERATOR', value: char });
            cursor++;
            continue;
        }

        else if (/[.]/.test(char)) {
            tokens.push({ type : 'SYMBOL', value : '.' });
            cursor++;   
            continue;
        }
        else if (char === '(') {
            tokens.push({ type: 'LPAREN', value: '(' });
            cursor++;
            continue;
        } 
        else if (char === ')') {
            tokens.push({ type: 'RPAREN', value: ')' });
            cursor++;
            continue;
        }

        cursor++;
    }
    return tokens;
}

function parseExpression(tokens) {
    let node = parseTerm(tokens);

    while (
        tokens[0] &&
        tokens[0].type === 'OPERATOR' &&
        (tokens[0].value === '+' || tokens[0].value === '-')
    ) {
        const operator = tokens.shift();      
        const rightNode = parseTerm(tokens);  

        node = {
            type: "BINARY_EXPRESSION",
            operator: operator.value,
            left: node,
            right: rightNode
        };
    }

    return node; 
}

function parseTerm(tokens)
{
    let node = parseFactor(tokens);

    while (
        tokens[0] &&
        tokens[0].type === 'OPERATOR' &&
        (tokens[0].value === '*' || tokens[0].value === '/')
    ) {
        const operator = tokens.shift();      
        const rightNode = parseFactor(tokens);  

        node = {
            type: "BINARY_EXPRESSION",
            operator: operator.value,
            left: node,
            right: rightNode
        };
    }

    return node; 
}

function parseFactor(tokens)
{
    let token = tokens.shift();

    if (!token) throw new Error("Unexpected end of input in Factor");

    if (token.type === 'NUMBER')
        return { type: 'NUMBER', value: token.value };

    if (token.type === 'VARIABLE')
        return { type: 'VARIABLE', value: token.value };
    
    if (token.type === 'STRING')
        return { type: 'STRING', value: token.value };

    if (token.type === 'LPAREN') 
    {
        const node = parseExpression(tokens);

        if (tokens[0] && tokens[0].type === 'RPAREN')
        {
            tokens.shift();
            return node;
        } 
        else
        {
            throw new Error("Missing closing parenthesis");
        }
    }
}

function parser(tokens) {
    const ast = { type: 'PROGRAM', body: [] };

    while (tokens.length > 0) {
        let token = tokens.shift();

        if (token.type === 'KEYWORD' && token.value === 'let') {

            let name = tokens.shift(); 

            let declaration = {
                type: 'DECLARATION',
                name: name.value,
                value: null
            };

            if (tokens[0] && tokens[0].type === 'OPERATOR' && tokens[0].value === '=') {
                tokens.shift(); 
                declaration.value = parseExpression(tokens);
            }
            if (tokens[0] && tokens[0].value === '.') tokens.shift();

            ast.body.push(declaration);
            }

        else if (token.type === 'KEYWORD' && token.value === 'print') {

            let expressionNode = parseExpression(tokens);

            if (tokens[0] && tokens[0].value === '.') tokens.shift();

            ast.body.push({
                type: 'PRINT',
                expression: expressionNode
            });
        }

        else {
            throw new Error("Unexpected token: " + token.value);
        }
    }

    return ast;
}

function codeGen(node) {
    switch(node.type) {

        case 'PROGRAM':
            return node.body.map(codeGen).join('\n');
       
        case 'STRING':
            return `"${node.value}"`; 

        case 'NUMBER':
            return node.value;

        case 'VARIABLE':
            return node.value;

        case 'BINARY_EXPRESSION':
            return `(${codeGen(node.left)} ${node.operator} ${codeGen(node.right)})`;

        case 'DECLARATION':
            return `const ${node.name} = ${codeGen(node.value)};`;

        case 'PRINT':
            return `console.log(${codeGen(node.expression)});`;

        default:
            throw new Error("Unknown node type: " + node.type);
    }
}

const code = `
    let x = 10.
    let y = 20.

    let result = (x + y) * 10.
    
    print result.
`;

function compiler(input) {
    const tokens = lexer(input);
    console.log(tokens);
    const ast = parser(tokens);
    const executableCode = codeGen(ast);
    return executableCode;
}

compiler(code);

function runner(input) {
    eval(input);
}

let exec = compiler(code);
console.log(exec);
runner(exec);

function interpret(ast) {
    const variables = {};

    for (let node of ast.body) {
        if (node.type === 'DECLARATION') {
            const value = evaluate(node.value, variables);
            variables[node.name] = value;
        }

        else if (node.type === 'PRINT') {
            const value = evaluate(node.expression, variables);
            console.log(value);
        }
    }
}

function evaluate(node, variables) {
    if (node.type === 'NUMBER') {
        return node.value;
    }

    if (node.type === 'VARIABLE') {
        if (variables[node.value] === undefined) {
            throw new Error(`Variable '${node.value}' is not defined`);
        }
        return variables[node.value];
    }

    if (node.type === 'BINARY_EXPRESSION') {
        const leftValue = evaluate(node.left, variables);
        const rightValue = evaluate(node.right, variables);

        switch (node.operator) {
            case '+': return leftValue + rightValue;
            case '-': return leftValue - rightValue;
            case '*': return leftValue * rightValue;
            case '/': return leftValue / rightValue;
        }
    }
}

function runCode() {
            const code = document.getElementById("code").value;
            const jsCode = compiler(code);
            
            // Capture console.log to display in #output
            let outputEl = document.getElementById("output");
            let logs = [];
            const originalLog = console.log;
            console.log = (...args) => logs.push(args.join(' '));

            try {
                runner(jsCode);
            } catch(err) {
                logs.push("Error: " + err.message);
            }

            console.log = originalLog;
            outputEl.textContent = logs.join('\n');
        }
const run = document.querySelector(".run-btn")

document.addEventListener("keydown", (e) => {
    // Check if Shift + Enter is pressed
    if (e.key === "Enter" && e.shiftKey) {
        e.preventDefault(); // prevent default newline if in textarea
        runCode();          // call your function
    }
});

//all css related
const toggle = document.querySelector(".theme-switch__sun-moon-container");

toggle.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
});

const sticker = document.querySelector(".sticker-cursor");

document.addEventListener("mousemove", (e) => {
  sticker.style.top = e.clientY + "px";
  sticker.style.left = e.clientX + "px";
});

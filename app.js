class CourseGenerator {
    constructor() {
        this.currentStage = 'outline';
        this.regenerateCount = 0;
        this.maxRegenerate = 5;
        this.currentOutline = '';
        this.currentScript = '';
        this.courseData = null;
        this.moduleScripts = {}; // 存储所有生成的模块讲稿
        this.outlineVersions = []; // 存储所有生成的大纲版本
        this.selectedOutlineIndex = -1; // 当前选中的大纲版本索引
        
        this.init();
    }
    
    init() {
        this.loadFromStorage();
        this.bindEvents();
    }
    
    bindEvents() {
        document.getElementById('courseForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.generateOutline();
        });
        
        document.getElementById('regenerateBtn').addEventListener('click', () => {
            this.regenerate();
        });
        
        document.getElementById('editBtn').addEventListener('click', () => {
            this.openEditModal();
        });
        
        document.getElementById('copyBtn').addEventListener('click', () => {
            this.copyContent();
        });
        
        document.getElementById('downloadBtn').addEventListener('click', () => {
            this.downloadWord();
        });
        
        document.getElementById('confirmBtn').addEventListener('click', () => {
            this.generateScript();
        });
        
        document.getElementById('generateModuleScriptBtn').addEventListener('click', () => {
            this.generateModuleScript();
        });
        
        document.querySelector('.close').addEventListener('click', () => {
            this.closeEditModal();
        });
        
        document.getElementById('saveEditBtn').addEventListener('click', () => {
            this.saveEdit();
        });
        
        document.getElementById('cancelEditBtn').addEventListener('click', () => {
            this.closeEditModal();
        });
        
        document.getElementById('backToOutlineBtn').addEventListener('click', () => {
            this.backToOutline();
        });
        
        document.getElementById('downloadFullScriptBtn').addEventListener('click', () => {
            this.downloadFullScript();
        });
        
        document.getElementById('outlineVersionSelect').addEventListener('change', (e) => {
            const selectedIndex = parseInt(e.target.value);
            if (!isNaN(selectedIndex) && selectedIndex >= 0 && selectedIndex < this.outlineVersions.length) {
                this.selectedOutlineIndex = selectedIndex;
                this.currentOutline = this.outlineVersions[selectedIndex];
                this.displayContent(this.currentOutline, `课程大纲 (AI生成) 版本 ${selectedIndex + 1}`);
                this.updateButtons(true);
                this.saveToStorage();
            }
        });
        
        window.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeEditModal();
            }
        });
        
        document.getElementById('apiKey').addEventListener('change', () => {
            this.saveToStorage();
        });
    }
    
    extractModulesFromOutline() {
        const outline = this.currentOutline;
        const moduleSelect = document.getElementById('moduleSelect');
        
        // 清空下拉菜单
        moduleSelect.innerHTML = '<option value="">请选择模块</option>';
        
        if (!outline) {
            console.log('大纲内容为空');
            return;
        }
        
        console.log('开始提取模块，大纲长度:', outline.length);
        console.log('大纲内容:', outline);
        
        // 提取模块信息，处理不同的换行符
        const lines = outline.split(/\r?\n/);
        let moduleIndex = 1;
        
        console.log('大纲行数:', lines.length);
        
        lines.forEach(line => {
            console.log('检查行:', line);
            
            // 尝试匹配多种可能的模块格式
            // 格式1: ### 模块 1: 模块名称
            const moduleMatch1 = line.match(/### 模块 (\d+):\s*(.*)/);
            if (moduleMatch1) {
                console.log('找到格式1模块:', moduleMatch1);
                const moduleNumber = moduleMatch1[1];
                const moduleName = moduleMatch1[2].trim();
                const option = document.createElement('option');
                option.value = moduleNumber;
                option.textContent = `模块 ${moduleNumber}: ${moduleName}`;
                moduleSelect.appendChild(option);
                moduleIndex++;
                return;
            }
            
            // 格式2: ## 模块 1: 模块名称
            const moduleMatch2 = line.match(/## 模块 (\d+):\s*(.*)/);
            if (moduleMatch2) {
                console.log('找到格式2模块:', moduleMatch2);
                const moduleNumber = moduleMatch2[1];
                const moduleName = moduleMatch2[2].trim();
                const option = document.createElement('option');
                option.value = moduleNumber;
                option.textContent = `模块 ${moduleNumber}: ${moduleName}`;
                moduleSelect.appendChild(option);
                moduleIndex++;
                return;
            }
            
            // 格式3: 模块 1: 模块名称
            const moduleMatch3 = line.match(/模块\s*(\d+):\s*(.*)/i);
            if (moduleMatch3) {
                console.log('找到格式3模块:', moduleMatch3);
                const moduleNumber = moduleMatch3[1];
                const moduleName = moduleMatch3[2].trim();
                const option = document.createElement('option');
                option.value = moduleNumber;
                option.textContent = `模块 ${moduleNumber}: ${moduleName}`;
                moduleSelect.appendChild(option);
                moduleIndex++;
                return;
            }
            
            // 格式4: 第1模块: 模块名称
            const moduleMatch4 = line.match(/第(\d+)模块[:：]\s*(.*)/i);
            if (moduleMatch4) {
                console.log('找到格式4模块:', moduleMatch4);
                const moduleNumber = moduleMatch4[1];
                const moduleName = moduleMatch4[2].trim();
                const option = document.createElement('option');
                option.value = moduleNumber;
                option.textContent = `模块 ${moduleNumber}: ${moduleName}`;
                moduleSelect.appendChild(option);
                moduleIndex++;
                return;
            }
        });
        
        console.log('提取完成，找到', moduleIndex - 1, '个模块');
        
        // 如果没有提取到模块，添加一个默认选项
        if (moduleIndex === 1) {
            console.log('没有找到模块，添加默认选项');
            const option = document.createElement('option');
            option.value = '1';
            option.textContent = '默认模块';
            moduleSelect.appendChild(option);
        }
    }
    
    generateModuleScript() {
        const moduleSelect = document.getElementById('moduleSelect');
        const selectedModule = moduleSelect.value;
        
        if (!selectedModule) {
            alert('请选择要生成讲稿的模块');
            return;
        }
        
        this.generateModuleScriptWithAPI(selectedModule);
    }
    
    generateModuleScriptWithAPI(moduleIndex) {
        const apiKey = document.getElementById('apiKey').value;
        
        if (!apiKey) {
            alert('请输入Kimi API Key');
            return;
        }
        
        const outputArea = document.getElementById('outputArea');
        outputArea.innerHTML = '<div class="placeholder"><p>正在生成模块讲稿，请稍候...</p></div>';
        
        // 从大纲中提取模块信息
        const outline = this.currentOutline;
        const lines = outline.split(/\r?\n/);
        let currentModule = 1;
        let moduleContent = '';
        let startIndex = -1;
        let endIndex = -1;
        
        // 找到目标模块的开始和结束位置
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i];
            
            // 检查是否是模块标题
            const isModuleTitle = /### 模块 \d+:|## 模块 \d+:|模块\s*\d+:|第\d+模块[:：]/.test(line);
            
            if (isModuleTitle) {
                if (currentModule == moduleIndex) {
                    startIndex = i;
                } else if (startIndex !== -1) {
                    endIndex = i;
                    break;
                }
                currentModule++;
            }
        }
        
        // 如果找到了开始位置但没有找到结束位置，说明是最后一个模块
        if (startIndex !== -1 && endIndex === -1) {
            endIndex = lines.length;
        }
        
        // 提取模块内容
        if (startIndex !== -1) {
            moduleContent = lines.slice(startIndex, endIndex).join('\n');
        }
        
        const prompt = `请根据以下模块信息生成详细的课程讲稿，采用ROPES模型（relate&review，overview，presentation，exercise，summary）：\n\n${moduleContent}\n\n讲稿应该使用Markdown格式，语言口语化，适合培训师朗读，结构清晰，内容丰富。`;
        
        fetch('https://api.moonshot.cn/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'moonshot-v1-8k',
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 8000
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.choices && data.choices[0] && data.choices[0].message) {
                const script = data.choices[0].message.content;
                this.currentScript = script;
                this.moduleScripts[moduleIndex] = script; // 存储生成的模块讲稿
                this.displayContent(script, `模块 ${moduleIndex} 讲稿 (AI生成)`);
                this.currentStage = 'script';
                this.regenerateCount = 0;
                this.updateButtons(true);
                this.saveToStorage();
            } else {
                throw new Error('API返回格式错误');
            }
        })
        .catch(error => {
            console.error('API调用失败:', error);
            alert('API调用失败，请检查API Key是否正确或稍后重试');
            const outputArea = document.getElementById('outputArea');
            outputArea.innerHTML = '<div class="placeholder"><p>API调用失败，请检查API Key是否正确或稍后重试</p></div>';
        });
    }
    

    
    generateOutline() {
        const courseData = {
            title: document.getElementById('courseTitle').value,
            duration: document.getElementById('courseDuration').value,
            targetAudience: document.getElementById('targetAudience').value,
            objectives: document.getElementById('courseObjectives').value.split('\n').filter(obj => obj.trim()),
            keyTopics: document.getElementById('keyTopics').value.split('\n').filter(topic => topic.trim()),
            teachingMethod: document.getElementById('teachingMethod').value,
            additionalNotes: document.getElementById('additionalNotes') ? document.getElementById('additionalNotes').value : ''
        };
        
        this.courseData = courseData;
        this.regenerateCount = 0;
        
        this.generateOutlineWithAPI(courseData);
    }
    
    generateOutlineWithAPI(courseData) {
        const apiKey = document.getElementById('apiKey').value;
        
        if (!apiKey) {
            alert('请输入Kimi API Key');
            return;
        }
        
        const outputArea = document.getElementById('outputArea');
        outputArea.innerHTML = '<div class="placeholder"><p>正在生成大纲，请稍候...</p></div>';
        
        const prompt = `请为以下企业培训课程生成详细的课程大纲：

课程标题：${courseData.title}
课程时长：${courseData.duration} 小时
目标受众：${courseData.targetAudience}
课程目标：
${courseData.objectives.map(obj => `- ${obj}`).join('\n')}
关键主题：
${courseData.keyTopics.map(topic => `- ${topic}`).join('\n')}
教学方法：${courseData.teachingMethod}
补充说明：${courseData.additionalNotes || '无'}

请生成一个结构清晰、内容完整的课程大纲，包括：
1. 课程基本信息
2. 课程目标
3. 详细的课程大纲（按模块划分）
4. 每个模块的学习目标、主要内容和教学活动
5. 课程评估方式
6. 补充说明（如果有）

大纲应该使用Markdown格式，结构清晰，层次分明。请使用"### 模块 X: 模块名称"的格式来命名模块。`;
        
        fetch('https://api.moonshot.cn/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'moonshot-v1-8k',
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 4000
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.choices && data.choices[0] && data.choices[0].message) {
                const outline = data.choices[0].message.content;
                
                // 添加到大纲版本数组
                this.outlineVersions.push(outline);
                this.selectedOutlineIndex = this.outlineVersions.length - 1;
                this.currentOutline = outline;
                
                this.displayContent(outline, `课程大纲 (AI生成) 版本 ${this.outlineVersions.length}`);
                this.currentStage = 'outline';
                this.updateButtons(true);
                this.saveToStorage();
            } else {
                throw new Error('API返回格式错误');
            }
        })
        .catch(error => {
            console.error('API调用失败:', error);
            alert('API调用失败，请检查API Key是否正确或稍后重试');
        });
    }
    
    generateScript() {
        if (!this.courseData) return;
        
        this.generateScriptWithAPI(this.courseData);
    }
    
    generateScriptWithAPI(courseData) {
        const apiKey = document.getElementById('apiKey').value;
        
        if (!apiKey) {
            alert('请输入Kimi API Key');
            return;
        }
        
        const outputArea = document.getElementById('outputArea');
        outputArea.innerHTML = '<div class="placeholder"><p>正在生成讲稿，请稍候...</p></div>';
        
        const prompt = `请根据以下企业培训课程信息生成详细的课程讲稿：

课程标题：${courseData.title}
课程时长：${courseData.duration} 小时
目标受众：${courseData.targetAudience}
课程目标：
${courseData.objectives.map(obj => `- ${obj}`).join('\n')}
关键主题：
${courseData.keyTopics.map(topic => `- ${topic}`).join('\n')}
教学方法：${courseData.teachingMethod}
补充说明：${courseData.additionalNotes || '无'}

请生成一个完整的课程讲稿，包括：
1. 开场白
2. 课程目标介绍
3. 每个模块的详细讲解内容
4. 互动环节的引导语
5. 案例分析的详细内容
6. 实战练习的指导
7. 课程总结
8. 课程评估说明
9. 结束语

讲稿应该使用Markdown格式，语言口语化，适合培训师朗读，结构清晰，内容丰富。`;
        
        fetch('https://api.moonshot.cn/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'moonshot-v1-8k',
                messages: [
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 8000
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.choices && data.choices[0] && data.choices[0].message) {
                const script = data.choices[0].message.content;
                this.currentScript = script;
                this.displayContent(script, '课程讲稿 (AI生成)');
                this.currentStage = 'script';
                this.regenerateCount = 0;
                this.updateButtons(true);
                this.saveToStorage();
            } else {
                throw new Error('API返回格式错误');
            }
        })
        .catch(error => {
            console.error('API调用失败:', error);
            alert('API调用失败，请检查API Key是否正确或稍后重试');
        });
    }
    
    regenerate() {
        if (this.regenerateCount >= this.maxRegenerate) {
            alert('已达到最大重新生成次数（5次）');
            return;
        }
        
        if (this.currentStage === 'outline') {
            this.generateOutlineWithAPI(this.courseData);
        } else {
            this.generateScriptWithAPI(this.courseData);
        }
        
        this.regenerateCount++;
        this.updateRegenerateCount();
        this.saveToStorage();
    }
    
    updateRegenerateCount() {
        const countElement = document.getElementById('countValue');
        const regenerateCountElement = document.getElementById('regenerateCount');
        
        countElement.textContent = this.regenerateCount;
        regenerateCountElement.style.display = 'block';
    }
    
    openEditModal() {
        const modal = document.getElementById('editModal');
        const editContent = document.getElementById('editContent');
        
        const content = this.currentStage === 'outline' ? this.currentOutline : this.currentScript;
        editContent.value = content;
        
        modal.style.display = 'flex';
    }
    
    closeEditModal() {
        const modal = document.getElementById('editModal');
        modal.style.display = 'none';
    }
    
    saveEdit() {
        const editContent = document.getElementById('editContent');
        const content = editContent.value;
        
        if (this.currentStage === 'outline') {
            this.currentOutline = content;
        } else {
            this.currentScript = content;
        }
        
        this.displayContent(content, this.currentStage === 'outline' ? '课程大纲' : '课程讲稿');
        this.closeEditModal();
        this.saveToStorage();
    }
    
    copyContent() {
        const content = this.currentStage === 'outline' ? this.currentOutline : this.currentScript;
        
        navigator.clipboard.writeText(content).then(() => {
            alert('内容已复制到剪贴板');
        }).catch(err => {
            alert('复制失败，请手动复制');
        });
    }
    
    downloadWord() {
        const content = this.currentStage === 'outline' ? this.currentOutline : this.currentScript;
        const title = this.currentStage === 'outline' ? '课程大纲' : '课程讲稿';
        this.downloadAsWord(content, title);
    }
    

    
    downloadAsWord(content, title) {
        try {
            // 创建HTML格式的内容
            const htmlContent = `
                <html>
                <head>
                    <meta charset="utf-8">
                    <title>${title}</title>
                    <style>
                        body { font-family: Microsoft YaHei, Arial, sans-serif; line-height: 1.6; }
                        h1 { color: #667eea; border-bottom: 2px solid #667eea; padding-bottom: 10px; }
                        h2 { color: #667eea; margin-top: 20px; }
                        h3 { color: #667eea; margin-top: 15px; }
                        ul, ol { margin-left: 30px; }
                        li { margin-bottom: 8px; }
                        p { margin-bottom: 15px; }
                    </style>
                </head>
                <body>
                    ${this.convertMarkdownToHtml(content)}
                </body>
                </html>
            `;
            
            // 创建Blob对象
            const blob = new Blob([htmlContent], { type: 'application/msword' });
            
            // 生成文件名
            const fileName = `${this.courseData ? this.courseData.title : title}_${title}_${new Date().toISOString().slice(0, 10)}.doc`;
            
            // 下载文件
            if (navigator.msSaveBlob) {
                // IE10+
                navigator.msSaveBlob(blob, fileName);
            } else {
                // 其他浏览器
                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = fileName;
                link.click();
                URL.revokeObjectURL(link.href);
            }
        } catch (error) {
            console.error('下载Word文档失败:', error);
            alert('下载Word文档失败，请稍后重试');
        }
    }
    
    convertMarkdownToHtml(markdown) {
        return markdown
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^#### (.*$)/gim, '<h4>$1</h4>')
            .replace(/^\- (.*$)/gim, '<ul><li>$1</li></ul>')
            .replace(/^\d+\. (.*$)/gim, '<ol><li>$1</li></ol>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>')
            .replace(/<\/ul><br><ul>/g, '')
            .replace(/<\/ol><br><ol>/g, '');
    }
    
    displayContent(content, title) {
        const outputArea = document.getElementById('outputArea');
        const panelTitle = document.getElementById('panelTitle');
        
        panelTitle.textContent = title;
        
        const formattedContent = this.formatContent(content);
        outputArea.innerHTML = `<div class="content-display">${formattedContent}</div>`;
    }
    
    formatContent(content) {
        let formatted = content
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^#### (.*$)/gim, '<h4>$1</h4>')
            .replace(/^\- (.*$)/gim, '<ul><li>$1</li></ul>')
            .replace(/^\d+\. (.*$)/gim, '<ol><li>$1</li></ol>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n\n/g, '</p><p>')
            .replace(/\n/g, '<br>');
        
        formatted = '<p>' + formatted + '</p>';
        formatted = formatted.replace(/<\/ul><br><ul>/g, '');
        formatted = formatted.replace(/<\/ol><br><ol>/g, '');
        
        return formatted;
    }
    
    updateButtons(hasContent) {
        const actionButtons = document.getElementById('actionButtons');
        const confirmBtn = document.getElementById('confirmBtn');
        const downloadFullScriptBtn = document.getElementById('downloadFullScriptBtn');
        const moduleSelectGroup = document.getElementById('moduleSelectGroup');
        const backToOutlineBtn = document.getElementById('backToOutlineBtn');
        const outlineVersionGroup = document.getElementById('outlineVersionGroup');
        
        if (hasContent) {
            actionButtons.style.display = 'block';
            actionButtons.style.display = 'flex';
            actionButtons.style.flexDirection = 'column';
            actionButtons.style.alignItems = 'stretch';
            
            if (this.currentStage === 'outline') {
                confirmBtn.style.display = 'block';
                downloadFullScriptBtn.style.display = 'block';
                moduleSelectGroup.style.display = 'block';
                backToOutlineBtn.style.display = 'none';
                outlineVersionGroup.style.display = 'block';
                this.updateOutlineVersionSelect();
                this.extractModulesFromOutline();
            } else {
                confirmBtn.style.display = 'none';
                downloadFullScriptBtn.style.display = 'block';
                moduleSelectGroup.style.display = 'none';
                backToOutlineBtn.style.display = 'block';
                outlineVersionGroup.style.display = 'none';
            }
        } else {
            actionButtons.style.display = 'none';
        }
    }
    
    updateOutlineVersionSelect() {
        const outlineVersionSelect = document.getElementById('outlineVersionSelect');
        
        // 清空下拉菜单
        outlineVersionSelect.innerHTML = '<option value="">请选择大纲版本</option>';
        
        // 添加所有大纲版本
        this.outlineVersions.forEach((version, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = `版本 ${index + 1}`;
            if (index === this.selectedOutlineIndex) {
                option.selected = true;
            }
            outlineVersionSelect.appendChild(option);
        });
    }
    
    backToOutline() {
        this.currentStage = 'outline';
        this.displayContent(this.currentOutline, '课程大纲 (AI生成)');
        this.updateButtons(true);
        this.saveToStorage();
    }
    
    downloadFullScript() {
        if (Object.keys(this.moduleScripts).length === 0) {
            alert('请先生成至少一个模块的讲稿');
            return;
        }
        
        // 按模块编号排序
        const sortedModuleKeys = Object.keys(this.moduleScripts).sort((a, b) => parseInt(a) - parseInt(b));
        
        // 构建完整讲稿内容
        let fullScript = `# ${this.courseData ? this.courseData.title : '课程'} - 完整讲稿\n\n`;
        
        sortedModuleKeys.forEach(moduleIndex => {
            const script = this.moduleScripts[moduleIndex];
            fullScript += script + '\n\n' + '='.repeat(80) + '\n\n';
        });
        
        // 下载完整讲稿
        this.downloadAsWord(fullScript, '完整讲稿');
    }
    
    saveToStorage() {
        const data = {
            currentStage: this.currentStage,
            regenerateCount: this.regenerateCount,
            currentOutline: this.currentOutline,
            currentScript: this.currentScript,
            courseData: this.courseData,
            apiKey: document.getElementById('apiKey').value,
            moduleScripts: this.moduleScripts,
            outlineVersions: this.outlineVersions,
            selectedOutlineIndex: this.selectedOutlineIndex
        };
        
        localStorage.setItem('courseGeneratorData', JSON.stringify(data));
    }
    
    loadFromStorage() {
        const savedData = localStorage.getItem('courseGeneratorData');
        
        if (savedData) {
            try {
                const data = JSON.parse(savedData);
                
                this.currentStage = data.currentStage || 'outline';
                this.regenerateCount = data.regenerateCount || 0;
                this.currentOutline = data.currentOutline || '';
                this.currentScript = data.currentScript || '';
                this.courseData = data.courseData;
                this.moduleScripts = data.moduleScripts || {};
                this.outlineVersions = data.outlineVersions || [];
                this.selectedOutlineIndex = data.selectedOutlineIndex || -1;
                
                if (data.apiKey) {
                    document.getElementById('apiKey').value = data.apiKey;
                }
                
                if (this.currentOutline) {
                    this.displayContent(this.currentOutline, '课程大纲');
                    this.updateButtons(true);
                    this.updateRegenerateCount();
                }
                
                if (data.courseData) {
                    document.getElementById('courseTitle').value = data.courseData.title || '';
                    document.getElementById('courseDuration').value = data.courseData.duration || '';
                    document.getElementById('targetAudience').value = data.courseData.targetAudience || '';
                    document.getElementById('courseObjectives').value = data.courseData.objectives ? data.courseData.objectives.join('\n') : '';
                    document.getElementById('keyTopics').value = data.courseData.keyTopics ? data.courseData.keyTopics.join('\n') : '';
                    document.getElementById('teachingMethod').value = data.courseData.teachingMethod || '';
                    if (document.getElementById('additionalNotes')) {
                        document.getElementById('additionalNotes').value = data.courseData.additionalNotes || '';
                    }
                }
            } catch (e) {
                console.error('加载保存的数据失败:', e);
            }
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new CourseGenerator();
});
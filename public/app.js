/**
 * Проект разработан: Тулкинов Даврон
 * Тема: Анализ инфраструктуры открытых ключей с помощью OpenSSL
 */

document.addEventListener('DOMContentLoaded', () => {
    // Stats
    let successCount = 0;
    let errorCount = 0;

    // --- DOM Elements ---
    const btnAnalyzeCert = document.getElementById('btnAnalyzeCert');
    const certDetailsContainer = document.getElementById('certDetailsContainer');
    const certTableBody = document.getElementById('certTableBody');
    const fieldExplanations = document.getElementById('fieldExplanations');

    const btnShowKeyCmd = document.getElementById('btnShowKeyCmd');
    const btnShowCSRCmd = document.getElementById('btnShowCSRCmd');
    const terminalText = document.getElementById('terminalText');
    const csrProfile = document.getElementById('csrProfile');
    const csrProfileList = document.getElementById('csrProfileList');

    const btnCAStart = document.getElementById('btnCAStart');
    const btnCASubmit = document.getElementById('btnCASubmit');
    const btnCAIssue = document.getElementById('btnCAIssue');
    const caResult = document.getElementById('caResult');

    const btnVerifyChain = document.getElementById('btnVerifyChain');
    const chainStatus = document.getElementById('chainStatus');

    const resultsLog = document.getElementById('resultsLog');
    const statSuccess = document.getElementById('statSuccess');
    const statError = document.getElementById('statError');
    const btnClearResults = document.getElementById('btnClearResults');

    // --- 1. Certificate Analysis ---
    btnAnalyzeCert.addEventListener('click', () => {
        const certData = [
            { field: 'Subject', value: 'CN=tulkinov.example.uz, O=Individual Project, C=UZ', desc: 'Владелец сертификата и его данные' },
            { field: 'Issuer', value: 'CN=Demo Root CA, O=PKI Analyzer, C=UZ', desc: 'Центр сертификации, выдавший и подписавший сертификат' },
            { field: 'Serial Number', value: '00:D3:B4:A1:02:FF:45:67', desc: 'Уникальный номер сертификата в базе CA' },
            { field: 'Valid From', value: new Date().toUTCString(), desc: 'Дата начала действия сертификата' },
            { field: 'Valid To', value: new Date(Date.now() + 31536000000).toUTCString(), desc: 'Дата окончания действия (через 1 год)' },
            { field: 'Public Key Algorithm', value: 'RSA (2048 bit)', desc: 'Алгоритм и длина открытого ключа владельца' },
            { field: 'Signature Algorithm', value: 'sha256WithRSAEncryption', desc: 'Алгоритм, использованный CA для подписи' },
            { field: 'Key Usage', value: 'Digital Signature, Key Encipherment', desc: 'Разрешенные операции с данным ключом' },
            { field: 'SAN', value: 'DNS:tulkinov.example.uz, DNS:www.tulkinov.example.uz', desc: 'Альтернативные имена субъекта (домены)' }
        ];

        certTableBody.innerHTML = '';
        fieldExplanations.innerHTML = '<h4>Описание полей:</h4>';

        certData.forEach(item => {
            const row = `<tr><td><strong>${item.field}</strong></td><td>${item.value}</td></tr>`;
            certTableBody.insertAdjacentHTML('beforeend', row);

            const exp = `<p><strong>${item.field}:</strong> ${item.desc}</p>`;
            fieldExplanations.insertAdjacentHTML('beforeend', exp);
        });

        certDetailsContainer.style.display = 'block';
        addAnalysisResult('Анализ сертификата', 'Успешно', 'openssl x509 -in cert.crt -text', 'Структура сертификата проанализирована', true);
        showStatusMessage('Сертификат успешно проанализирован', 'success');
    });

    // --- 2. Keys and CSR Generation ---
    btnShowKeyCmd.addEventListener('click', () => {
        const type = document.getElementById('keyType').value;
        let cmd = '';
        if (type === 'rsa2048') cmd = 'openssl genrsa -out private.key 2048';
        else if (type === 'rsa4096') cmd = 'openssl genrsa -out private.key 4096';
        else cmd = 'openssl ecparam -genkey -name prime256v1 -out ec_private.key';

        terminalText.textContent = cmd;
        csrProfile.style.display = 'none';
        addAnalysisResult('Генерация ключа', 'Команда сформирована', cmd, 'Выбрана конфигурация ' + type, true);
    });

    btnShowCSRCmd.addEventListener('click', () => {
        const cn = document.getElementById('csrCN').value || 'example.com';
        const o = document.getElementById('csrO').value || 'My Organization';
        const c = document.getElementById('csrC').value || 'UZ';
        const email = document.getElementById('csrEmail').value || 'admin@example.com';

        const cmd = `openssl req -new -key private.key -out request.csr -subj "/C=${c}/O=${o}/CN=${cn}/emailAddress=${email}"`;
        terminalText.textContent = cmd;

        csrProfileList.innerHTML = `
            <li><strong>CN:</strong> ${cn}</li>
            <li><strong>O:</strong> ${o}</li>
            <li><strong>C:</strong> ${c}</li>
            <li><strong>Email:</strong> ${email}</li>
            <li><strong>Algo:</strong> ${document.getElementById('keyType').value.toUpperCase()}</li>
        `;
        csrProfile.style.display = 'block';
        addAnalysisResult('Создание CSR', 'Команда сформирована', cmd, 'Параметры субъекта заданы пользователем', true);
    });

    // --- 3. CA Simulation ---
    btnCAStart.addEventListener('click', () => {
        resetCASteps();
        document.getElementById('step1').classList.add('active');
        btnCASubmit.disabled = false;
        showStatusMessage('CSR подготовлен к отправке', 'info');
    });

    btnCASubmit.addEventListener('click', () => {
        document.getElementById('step2').classList.add('active');
        document.getElementById('step3').classList.add('active');
        btnCAIssue.disabled = false;
        btnCASubmit.disabled = true;
        showStatusMessage('Данные получены и проверены CA', 'info');
    });

    btnCAIssue.addEventListener('click', () => {
        document.getElementById('step4').classList.add('active');
        const cn = document.getElementById('csrCN').value || 'tulkinov.example.uz';
        
        document.getElementById('issuedSubject').textContent = `CN=${cn}`;
        document.getElementById('issuedSerial').textContent = Math.random().toString(16).slice(2, 10).toUpperCase();
        document.getElementById('issuedFrom').textContent = new Date().toLocaleDateString();
        document.getElementById('issuedTo').textContent = new Date(Date.now() + 31536000000).toLocaleDateString();
        
        caResult.style.display = 'block';
        btnCAIssue.disabled = true;
        
        addAnalysisResult('Выпуск сертификата', 'Сертификат подписан', 'openssl x509 -req -days 365...', 'CA успешно выпустил сертификат', true);
        showStatusMessage('Сертификат успешно выпущен!', 'success');
    });

    function resetCASteps() {
        ['step1', 'step2', 'step3', 'step4'].forEach(id => document.getElementById(id).classList.remove('active'));
        caResult.style.display = 'none';
        btnCAIssue.disabled = true;
    }

    // --- 4. Trust Chain Verification ---
    btnVerifyChain.addEventListener('click', () => {
        const root = document.getElementById('chkRoot').checked;
        const int = document.getElementById('chkInt').checked;
        const valid = document.getElementById('chkValid').checked;

        const nodes = {
            root: document.getElementById('nodeRoot'),
            int: document.getElementById('nodeInt'),
            cert: document.getElementById('nodeCert')
        };

        // Reset classes
        Object.values(nodes).forEach(n => { n.classList.remove('valid', 'invalid'); });

        let statusText = '';
        let isSuccess = false;

        if (!root) {
            nodes.root.classList.add('invalid');
            statusText = 'Ошибка: Корневой центр сертификации (Root CA) не найден в хранилище доверия.';
        } else if (!int) {
            nodes.root.classList.add('valid');
            nodes.int.classList.add('invalid');
            statusText = 'Ошибка: Отсутствует промежуточный сертификат (Intermediate CA) в цепочке.';
        } else if (!valid) {
            nodes.root.classList.add('valid');
            nodes.int.classList.add('valid');
            nodes.cert.classList.add('invalid');
            statusText = 'Ошибка: Срок действия сертификата сервера истёк или ещё не наступил.';
        } else {
            Object.values(nodes).forEach(n => n.classList.add('valid'));
            statusText = 'Цепочка доверия корректна. Соединение защищено.';
            isSuccess = true;
        }

        chainStatus.textContent = statusText;
        chainStatus.className = 'status-msg ' + (isSuccess ? 'valid' : 'invalid');
        chainStatus.style.background = isSuccess ? '#dcfce7' : '#fef2f2';
        chainStatus.style.color = isSuccess ? '#166534' : '#991b1b';

        addAnalysisResult('Проверка цепочки', isSuccess ? 'Успешно' : 'Ошибка', 'openssl verify -CAfile...', statusText, isSuccess);
    });

    // --- 5. Analysis Results Management ---
    function addAnalysisResult(op, status, cmd, detail, isSuccess) {
        if (resultsLog.querySelector('.log-empty')) {
            resultsLog.innerHTML = '';
        }

        if (isSuccess) successCount++; else errorCount++;
        updateStats();

        const time = new Date().toLocaleTimeString();
        const item = `
            <div class="log-item">
                <div class="log-status ${isSuccess ? 'success' : 'error'}"></div>
                <div class="log-time">${time}</div>
                <div class="log-content">
                    <h5>${op} — <small>${status}</small></h5>
                    <p><code>${cmd}</code></p>
                    <p>${detail}</p>
                </div>
            </div>
        `;
        resultsLog.insertAdjacentHTML('afterbegin', item);
    }

    function updateStats() {
        statSuccess.textContent = successCount;
        statError.textContent = errorCount;
    }

    btnClearResults.addEventListener('click', () => {
        resultsLog.innerHTML = '<div class="log-empty">Журнал пуст. Выполните операции для фиксации результатов.</div>';
        successCount = 0;
        errorCount = 0;
        updateStats();
        showStatusMessage('Журнал очищен', 'info');
    });

    // --- Helpers ---
    window.copyCommand = function() {
        const text = terminalText.textContent;
        if (text.startsWith('#')) return;
        navigator.clipboard.writeText(text).then(() => {
            showStatusMessage('Команда скопирована в буфер', 'success');
        });
    };

    // Generic copy for command cards
    document.querySelectorAll('.copy-btn-icon').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const code = e.target.parentElement.querySelector('code').textContent;
            navigator.clipboard.writeText(code).then(() => {
                showStatusMessage('Команда скопирована', 'success');
            });
        });
    });

    function showStatusMessage(msg, type) {
        const toast = document.createElement('div');
        toast.style.position = 'fixed';
        toast.style.bottom = '20px';
        toast.style.right = '20px';
        toast.style.padding = '10px 20px';
        toast.style.borderRadius = '8px';
        toast.style.color = 'white';
        toast.style.zIndex = '2000';
        toast.style.fontSize = '0.9rem';
        toast.style.boxShadow = '0 10px 15px -3px rgba(0,0,0,0.1)';
        
        if (type === 'success') toast.style.background = 'var(--success)';
        else if (type === 'error') toast.style.background = 'var(--error)';
        else toast.style.background = 'var(--secondary)';

        toast.textContent = msg;
        document.body.appendChild(toast);

        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.5s';
            setTimeout(() => toast.remove(), 500);
        }, 3000);
    }
});

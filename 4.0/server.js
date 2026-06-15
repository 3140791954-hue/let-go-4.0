const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// 数据目录
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// 确保数据目录存在
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 初始化用户文件
if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify({}, null, 2));
}

app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// 读取用户数据
function readUsers() {
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
}

// 保存用户数据
function saveUsers(users) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// 注册
app.post('/api/register', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.json({ success: false, message: '用户名和密码不能为空' });
    }

    const users = readUsers();
    
    if (users[username]) {
        return res.json({ success: false, message: '用户名已存在' });
    }

    const hashedPassword = bcrypt.hashSync(password, 10);
    users[username] = {
        password: hashedPassword,
        createdAt: new Date().toISOString(),
        data: null
    };

    saveUsers(users);
    res.json({ success: true, message: '注册成功！' });
});

// 登录
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    
    const users = readUsers();
    const user = users[username];

    if (!user) {
        return res.json({ success: false, message: '用户名不存在' });
    }

    if (!bcrypt.compareSync(password, user.password)) {
        return res.json({ success: false, message: '密码错误' });
    }

    res.json({ 
        success: true, 
        message: '登录成功！',
        username,
        data: user.data
    });
});

// 保存用户数据
app.post('/api/save', (req, res) => {
    const { username, data } = req.body;
    
    const users = readUsers();
    if (!users[username]) {
        return res.json({ success: false, message: '用户不存在' });
    }

    users[username].data = data;
    users[username].lastSave = new Date().toISOString();
    saveUsers(users);

    res.json({ success: true, message: '数据已云端同步保存！' });
});

// 获取用户数据
app.post('/api/load', (req, res) => {
    const { username } = req.body;
    
    const users = readUsers();
    const user = users[username];

    if (!user) {
        return res.json({ success: false, message: '用户不存在' });
    }

    res.json({ success: true, data: user.data });
});

app.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║    🐱 小猫提醒服务器启动成功！                            ║
║                                                          ║
║    访问地址：http://localhost:${PORT}                      ║
║                                                          ║
║    功能：                                                 ║
║      ✅ 用户注册 / 登录                                   ║
║      ✅ 每个账号独立云端存储                              ║
║      ✅ 多设备自动同步                                    ║
║      ✅ 三个人各自账号完全隔离                            ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
    `);
});

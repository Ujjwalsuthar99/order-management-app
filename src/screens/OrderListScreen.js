import React, { useEffect, useState } from 'react';
import {
    View,
    StyleSheet,
    ScrollView,
    Alert,
    FlatList,
    KeyboardAvoidingView,
    Platform,
    Image
} from 'react-native';
import {
    Card,
    Title,
    Paragraph,
    TextInput,
    Button,
    Chip,
    ActivityIndicator,
} from 'react-native-paper';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { generatePDF } from 'react-native-html-to-pdf';
import DatabaseHelper from '../database/DatabaseHelper';
import CustomerCard from './CustomerCard';

const OrderListScreen = ({ navigation }) => {
    const [orders, setOrders] = useState([]);
    const [filteredOrders, setFilteredOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [savingId, setSavingId] = useState(null);
    const [pdfLoading, setPdfLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const loadOrders = async () => {
        try {
            setLoading(true);
            const result = await DatabaseHelper.getAllOrders();

            // [
            //  { 
            //     order_id:"",
            //     order_date: "",
            //     customer_map: {
            //         name, phone, address
            //     },
            //     items: list
            //  }]
            const ordersLIst = [];

            for (let i = 0; i < result.rows.length; i++) {
                const orderData = {};
                const list = [];
                const row = result.rows.item(i);

                console.log("row", row);

                const orderItems = await DatabaseHelper.getOrderItemsByOrderId(row.id);
                console.log("orderItems", orderItems);
                orderData.order_id = row.id;
                orderData.order_date = row.order_date;
                orderData.customer_info = {
                    name: row.customer_name,
                    phone: row.customer_phone,
                    address: row.customer_address
                };
                for (let j = 0; j < orderItems.length; j++) {
                    const item = orderItems[j];
                    list.push({
                        id: item.id,
                        dn_no: item.dn_no,
                        color: item.color,
                        s: (item.s ?? 0).toString(),
                        m: (item.m ?? 0).toString(),
                        l: (item.l ?? 0).toString(),
                        xl: (item.xl ?? 0).toString(),
                        xxl: (item.xxl ?? 0).toString(),
                        xxxl: (item.xxxl ?? 0).toString(),
                        total_qty: (item.total_qty ?? 0),
                        amount: item.amount,
                        order_date: row.order_date,
                        transport_name: item.transport_name || ''
                    });
                }
                orderData.items = list;
                ordersLIst.push(orderData);
            }
            setOrders(ordersLIst);
            setFilteredOrders(ordersLIst.slice(0, 10)); // show first 10 initially


        } catch (error) {
            console.error('Load orders error', error);
            Alert.alert('Error', 'Failed to load orders');
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        const unsub = navigation?.addListener?.('focus', loadOrders);
        loadOrders();
        return () => unsub && unsub();
    }, []);

    const onSearch = (query) => {
        setSearchQuery(query);
        if (!query.trim()) {
            // if empty search, show only first 10 entries again
            setFilteredOrders(orders.slice(0, 10));
            return;
        }

        const lower = query.toLowerCase();
        const filtered = orders.filter(
            (o) =>
                o.order_id?.toString().toLowerCase().includes(lower)
        );
        setFilteredOrders(filtered);
    };


    const updateOrderInDb = async (order) => {
        try {
            console.log("🟢 Updating order:", order);
            setSavingId(order.order_id);

            // 1️⃣ Fetch previous order and items
            const prevOrder = await DatabaseHelper.getOrderById(order.order_id);
            if (!prevOrder) {
                Alert.alert("Error", "Order not found in database.");
                return;
            }

            const prevItems = await DatabaseHelper.getOrderItemsByOrderId(order.order_id);
            console.log("Previous order items:", prevItems);

            // 2️⃣ Loop through each current item to update
            for (const currItem of order.items) {
                // Find the matching previous item
                const prevItem = prevItems.find((p) => p.id === currItem.id);
                if (!prevItem) continue;

                // Fetch product to update stock
                const product = await DatabaseHelper.getProductByDnNo(currItem.dn_no);
                if (!product) {
                    console.warn(`⚠️ Product not found for DN No: ${currItem.dn_no}`);
                    continue;
                }

                // 3️⃣ Calculate stock difference
                const prevSizes = {
                    s: parseInt(prevItem.s || "0", 10),
                    m: parseInt(prevItem.m || "0", 10),
                    l: parseInt(prevItem.l || "0", 10),
                    xl: parseInt(prevItem.xl || "0", 10),
                    xxl: parseInt(prevItem.xxl || "0", 10),
                    xxxl: parseInt(prevItem.xxxl || "0", 10),
                };

                const currSizes = {
                    s: parseInt(currItem.s || "0", 10),
                    m: parseInt(currItem.m || "0", 10),
                    l: parseInt(currItem.l || "0", 10),
                    xl: parseInt(currItem.xl || "0", 10),
                    xxl: parseInt(currItem.xxl || "0", 10),
                    xxxl: parseInt(currItem.xxxl || "0", 10),
                };

                // Adjust stock (return previous stock, subtract new)
                const newStock = {
                    s: product.s + prevSizes.s - currSizes.s,
                    m: product.m + prevSizes.m - currSizes.m,
                    l: product.l + prevSizes.l - currSizes.l,
                    xl: product.xl + prevSizes.xl - currSizes.xl,
                    xxl: product.xxl + prevSizes.xxl - currSizes.xxl,
                    xxxl: product.xxxl + prevSizes.xxxl - currSizes.xxxl,
                };

                // Check stock validity
                if (
                    newStock.s < 0 ||
                    newStock.m < 0 ||
                    newStock.l < 0 ||
                    newStock.xl < 0 ||
                    newStock.xxl < 0 ||
                    newStock.xxxl < 0
                ) {
                    Alert.alert(
                    "Error",
                    `Insufficient stock for DN No: ${currItem.dn_no}`
                    );
                    return;
                }

                // 4️⃣ Update product stock in DB
                const newTotalQty =
                    newStock.s +
                    newStock.m +
                    newStock.l +
                    newStock.xl +
                    newStock.xxl +
                    newStock.xxxl;

                console.log("📦 Updating product stock:", newStock);

                await DatabaseHelper.updateProductQty(currItem.dn_no, newTotalQty, newStock);
                console.log("")
                // 5️⃣ Update order item in DB
                const totalQty =
                    currSizes.s +
                    currSizes.m +
                    currSizes.l +
                    currSizes.xl +
                    currSizes.xxl +
                    currSizes.xxxl;
                
                console.log("currItem.id", currItem.id);
                await DatabaseHelper.executeQuery(
                    `
                    UPDATE orders_items
                    SET color = ?, s = ?, m = ?, l = ?, xl = ?, xxl = ?, xxxl = ?, total_qty = ?
                    WHERE id = ?
                `,
                    [
                        currItem.color,
                        currSizes.s,
                        currSizes.m,
                        currSizes.l,
                        currSizes.xl,
                        currSizes.xxl,
                        currSizes.xxxl,
                        totalQty,
                        currItem.id,
                    ]
                );

                console.log(`✅ Updated item: ${currItem.dn_no}`);
            }

            Alert.alert("Success", "Order updated successfully.");
            await loadOrders();
        } catch (error) {
            console.error("❌ Error in updateOrderInDb:", error);
            Alert.alert("Error", "Failed to update order. Please try again.");
        } finally {
            setSavingId(null);
        }
    };


    const onChangeField = (id, field, value) => {
        setOrders(prev => prev.map(o => (
            o.items ? { ...o, items: o.items.map(i => i.id === id ? { ...i, [field]: value } : i) } : o
        )));

        setFilteredOrders(prev => prev.map(o => (
            o.items ? { ...o, items: o.items.map(i => i.id === id ? { ...i, [field]: value } : i) } : o
        )));
    };

    async function getLocalImageBase64(imageModule) {
        const { uri } = Image.resolveAssetSource(imageModule);

        const response = await fetch(uri);
        console.log("response: ", response)
        const blob = await response.blob();
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
        });
    }
    const generateInvoiceHTML = async (customer, orders) => {
        const COMPANY_NAME = "Amit Creation";
        const ADDRESS = "Shri Hari Industries Estate, Gala no. 214, 217, 2nd Floor, Near Narayan Industry, Chinchpada, Vasai (East) MH-401208.";
        const GST_NO = "27EHTPK1865D1ZZ";
        const EMAIL = "Amitcreation92@gmail.com";
        const CONTACT = "7498670449";
        const LOGO_PATH = "/Users/ujjwalsuthar/orderApp/src/assets/icons/logo.png";
        // const LOGO_BASE64 = getBase64Image(LOGO_PATH);
        const LOGO_BASE64 = await getLocalImageBase64(require('../assets/icons/logo.png'));

        const transportName = orders?.[0]?.transportName || "";
        let totalQuantity = 0;

        const rows = orders.map((order, idx) => {
            const qty = Number(order.total_qty ?? 0);
            totalQuantity += qty;
            return `
            <tr>
                <td>${idx + 1}</td>
                <td>${order.dn_no || ""}</td>
                <td>${order.color || ""}</td>
                <td>${order.s || "0"}</td>
                <td>${order.m || "0"}</td>
                <td>${order.l || "0"}</td>
                <td>${order.xl || "0"}</td>
                <td>${order.xxl || "0"}</td>
                <td>${order.xxxl || "0"}</td>
                <td>${order.total_qty || "0"}</td>
                <td>${order.amount || "0"}</td>
            </tr>`;
        }).join("");

        return `
        <html>
        <head>
            <meta charset="utf-8" />
            <style>
            body {
                font-family: Helvetica, Arial, sans-serif;
                margin: 40px;
                font-size: 10pt;
            }
            .header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                border-bottom: 2px solid #000;
                padding-bottom: 10px;
                margin-bottom: 15px;
            }
            .logo {
                width: 90px;
                height: 90px;
                object-fit: contain;
            }
            .company-center {
                text-align: center;
                flex: 1;
            }
            .company-name {
                font-size: 22pt;
                font-weight: bold;
                margin: 0;
            }
            .contact-info {
                font-size: 9pt;
                line-height: 1.4;
                text-align: right;
            }
            .info-line {
                margin: 0;
            }

            .customer-box {
                border: 1px solid #000;
                padding: 10px;
                margin-top: 10px;
                display: flex;
                justify-content: space-between;
            }
            .cust-left, .cust-right {
                width: 48%;
                font-size: 10pt;
                line-height: 1.4;
            }

            .table {
                border-collapse: collapse;
                width: 100%;
                margin-top: 20px;
                font-size: 10pt;
            }
            .table th, .table td {
                border: 1px solid #000;
                text-align: center;
                padding: 4px;
            }
            .table th {
                background-color: #f0f0f0;
                font-weight: bold;
            }
            .total-row {
                background-color: #f0f0f0;
                font-weight: bold;
            }
            .footer {
                margin-top: 520px;
                text-align: center;
                font-weight: bold;
                font-size: 12pt;
            }
            </style>
        </head>
        <body>
            <div class="header">
            <img src="${LOGO_BASE64}" class="logo" />
            <div class="company-center">
                <div class="company-name">${COMPANY_NAME}</div>
                <div class="info-line"><b>Email:</b> ${EMAIL}</div>
                <div class="info-line"><b>GSTIN:</b> ${GST_NO}<b style="margin-left: 30px;">Contact:</b> ${CONTACT}</div>
                <div class="info-line">${ADDRESS}</div>
            </div>
            </div>

            <div class="customer-box">
                <div class="cust-left">
                    <p><b>Customer Name:</b> ${customer.name || ""}</p>
                    <p><b>Phone:</b> ${customer.phone || ""}</p>
                    <p><b>Address:</b> ${customer.address || ""}</p>
                </div>
                <div class="cust-right">
                    <p><b>Transport Name:</b> ${transportName}</p>
                    <p><b>Order No:</b> ${customer.order_no || ""}</p>
                    <p><b>Date:</b> ${customer.date || ""}</p>
                </div>
            </div>

            <table class="table">
            <thead>
                <tr>
                <th>S.R.</th>
                <th>D.N. No.</th>
                <th>Color</th>
                <th>S</th>
                <th>M</th>
                <th>L</th>
                <th>XL</th>
                <th>XXL</th>
                <th>XXXL</th>
                <th>Total</th>
                <th>Rate</th>
                </tr>
            </thead>
            <tbody>
                ${rows}
                <tr class="total-row">
                <td colspan="9" style="text-align:right;">Total Item</td>
                <td>${totalQuantity}</td>
                <td></td>
                </tr>
            </tbody>
            </table>

            <div class="footer">Thank You!</div>
        </body>
        </html>`;
    };

    const generatePdff = async (ordersToSend) => {
        console.log("ordersToSend: ", ordersToSend);
        const customerData = ordersToSend.customer_info;
        let htmlContent = await generateInvoiceHTML({...customerData, date: ordersToSend.order_date, order_no: ordersToSend.order_id}, ordersToSend.items);
        console.log("htmlContent: ", htmlContent);
        const options = { html: htmlContent, fileName: `Order_Report_${Date.now()}`, directory: 'Documents', base64: true };
        // const options = { html: htmlContent, fileName: `Order_Report_${Date.now()}`, directory: 'Documents' };
        const result = generatePDF(options).then(async (res) => {
            shareBase64PdfToWhatsApp(res.base64);
        });
    }

    const generatePDFs = async (ordersToSend) => {
        generatePdff(ordersToSend);
    }

    const shareBase64PdfToWhatsApp = async (base64String) => {
        try {
            const filePath = `${RNFS.CachesDirectoryPath}/order_report_${Date.now()}.pdf`;
            await RNFS.writeFile(filePath, base64String, 'base64');
            await Share.open({
                url: `file://${filePath}`,
                type: 'application/pdf',
                social: Share.Social.WHATSAPP,
                failOnCancel: false,
            });
        } catch (error) {
            console.error('Share error', error);
            Alert.alert('Error', 'Failed to share PDF via WhatsApp');
        }
    };

    const renderOrder = ({ item }) => {
        // [ {orders :
        //  { 
        //     order_id:"",
        //     order_date: "",
        //     customer_map: {
        //         name, phone, address
        //     },
        //     items: list
        //  }}]
        return (
            <Card style={styles.orderCard}>
                <Card.Content>
                    <CustomerCard customer={item.customer_info} />
                    <View style={styles.row}>
                        <Chip style={styles.chip}>#{item.order_id}</Chip>
                    </View>
                    {item?.items?.map((i) => (
                        <View key={i.id} style={{ marginBottom: 12, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: '#eee' }}>
                            <Title style={styles.title}>{i.dn_no}</Title>
                            <TextInput
                                label="Color"
                                value={i.color ?? ''}
                                onChangeText={(t) => onChangeField(i.id, 'color', t)}
                                style={styles.input}
                                mode="outlined"
                            />

                            <Paragraph style={styles.sub}>Size quantities</Paragraph>

                            <View style={styles.sizesRow}>
                                <TextInput
                                    label="S"
                                    value={i.s}
                                    onChangeText={(t) => onChangeField(i.id, 's', t.replace(/[^0-9]/g, ''))}
                                    keyboardType="numeric"
                                    style={styles.sizeInput}
                                    mode="outlined"
                                />
                                <TextInput
                                    label="M"
                                    value={i.m}
                                    onChangeText={(t) => onChangeField(i.id, 'm', t.replace(/[^0-9]/g, ''))}
                                    keyboardType="numeric"
                                    style={styles.sizeInput}
                                    mode="outlined"
                                />
                                <TextInput
                                    label="L"
                                    value={i.l}
                                    onChangeText={(t) => onChangeField(i.id, 'l', t.replace(/[^0-9]/g, ''))}
                                    keyboardType="numeric"
                                    style={styles.sizeInput}
                                    mode="outlined"
                                />
                            </View>

                            <View style={styles.sizesRow}>
                                <TextInput
                                    label="XL"
                                    value={i.xl}
                                    onChangeText={(t) => onChangeField(i.id, 'xl', t.replace(/[^0-9]/g, ''))}
                                    keyboardType="numeric"
                                    style={styles.sizeInput}
                                    mode="outlined"
                                />
                                <TextInput
                                    label="XXL"
                                    value={i.xxl}
                                    onChangeText={(t) => onChangeField(i.id, 'xxl', t.replace(/[^0-9]/g, ''))}
                                    keyboardType="numeric"
                                    style={styles.sizeInput}
                                    mode="outlined"
                                />
                                <TextInput
                                    label="XXXL"
                                    value={i.xxxl}
                                    onChangeText={(t) => onChangeField(i.id, 'xxxl', t.replace(/[^0-9]/g, ''))}
                                    keyboardType="numeric"
                                    style={styles.sizeInput}
                                    mode="outlined"
                                />
                            </View>

                            <Paragraph style={styles.sub}>
                                Total: {(() => {
                                    const s = parseInt(i.s || '0', 10) || 0;
                                    const m = parseInt(i.m || '0', 10) || 0;
                                    const l = parseInt(i.l || '0', 10) || 0;
                                    const xl = parseInt(i.xl || '0', 10) || 0;
                                    const xxl = parseInt(i.xxl || '0', 10) || 0;
                                    const xxxl = parseInt(i.xxxl || '0', 10) || 0;
                                    return s + m + l + xl + xxl + xxxl;
                                })()}
                                {'  '}| Rate: ₹{i.amount}
                            </Paragraph>
                        </View>
                    ))}



                    <View style={styles.actions}>
                        <Button
                            mode="outlined"
                            onPress={() => updateOrderInDb(item)}
                            loading={savingId === item.order_id}
                            disabled={savingId === item.order_id}
                            style={styles.actionButton}>
                            Save
                        </Button>

                        <Button
                            mode="contained"
                            onPress={async () => {
                                const base64 = await generatePDFs(item);
                                if (base64) await shareBase64PdfToWhatsApp(base64);
                            }}
                            style={styles.actionButtonContained}>
                            PDF & Share
                        </Button>
                    </View>
                </Card.Content>
            </Card>
        );
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator animating size="large" />
            </View>
        );
    }
    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ flex: 1 }}>
            <View style={{ padding: 16 }}>
                <TextInput
                    label="Search by Order ID"
                    value={searchQuery}
                    onChangeText={onSearch}
                    mode="outlined"
                    style={{ marginBottom: 16 }}
                />
            </View>
            {filteredOrders.length === 0 ? (
                <View style={styles.center}>
                    <Paragraph>No orders found</Paragraph>
                </View>
            ) : (
                <FlatList
                    data={filteredOrders}
                    renderItem={renderOrder}
                    keyExtractor={(item) => item.order_id.toString()}
                    contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
                />
            )}
        </KeyboardAvoidingView>
    );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#F5F5F5' },
    orderCard: { marginBottom: 12 },
    title: { fontSize: 16, fontWeight: 'bold' },
    chip: { alignSelf: 'center' },
    input: { marginBottom: 12 },
    sizesRow: { flexDirection: 'row', justifyContent: 'space-between' },
    sizeInput: { flex: 1, marginRight: 8, marginBottom: 12 },
    sub: { marginBottom: 8, color: '#555' },
    actions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
    actionButton: { flex: 1, marginRight: 8 },
    actionButtonContained: { flex: 1 },
    headerActions: { flexDirection: 'row', padding: 16, justifyContent: 'flex-end' },
    center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 16 },
});

export default OrderListScreen;
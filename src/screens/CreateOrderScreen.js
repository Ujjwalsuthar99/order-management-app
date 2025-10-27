import React, {useState, useEffect} from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
  FlatList,
  Text,
  Image
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  TextInput,
  Button,
  Menu,
  Provider,
  Chip,
} from 'react-native-paper';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { generatePDF } from 'react-native-html-to-pdf';
import DatabaseHelper from '../database/DatabaseHelper';
const DROPDOWN_WIDTH = 320;
const CreateOrderScreen = ({navigation}) => {
  const [loading, setLoading] = useState(false);
  const [orderItems, setOrderItems] = useState([]);
  const [customerData, setCustomerData] = useState({
    name: '',
    phone: '',
    address: '',
  });
  const [productData, setProductData] = useState({
    dn_no: '',
    color: '',
    s: '',
    m: '',
    l: '',
    xl: '',
    xxl: '',
    xxxl: '',
    qty: '',
    amount: '',
    transportName: '',
  });
  const [selectedCustomerName, setSelectedCustomerName] = useState('');
  const [allCustomers, setAllCustomers] = useState([]);
  const [customerMenuVisible, setCustomerMenuVisible] = useState(false);
  const [filteredCustomers, setFilteredCustomers] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [productMenuVisible, setProductMenuVisible] = useState(false);
  const [filteredProducts, setFilteredProducts] = useState([]); 
  const [availableQty, setAvailableQty] = useState('');
  const [pdfBase64, setPdfBase64] = useState(null);
  const [orderId, setOrderId] = useState(null);

  async function getLocalImageBase64(imageModule) {
    const { uri } = Image.resolveAssetSource(imageModule);

    const response = await fetch(uri);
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

    const generatePdff = async (filteredOrders) => {
        let htmlContent = await generateInvoiceHTML({...customerData, date: new Date().toLocaleDateString(), order_no: orderId}, filteredOrders);
        const options = { html: htmlContent, fileName: `Order_Report_${Date.now()}`, directory: 'Documents', base64: true };
        const result = generatePDF(options).then(async (res) => {
            shareBase64PdfToWhatsApp(res.base64);
        });
    }


  const generatePDFs = async (filteredOrders) => {
    generatePdff(filteredOrders);
  }
  const shareBase64PdfToWhatsApp = async (base64String) => {
    try {
      if (!base64String) {
        Alert.alert('Error', 'No PDF available to share.');
        return;
      }
      const filePath = `${RNFS.CachesDirectoryPath}/order_report_${Date.now()}.pdf`;
      await RNFS.writeFile(filePath, base64String, 'base64');
      await Share.open({
        url: `file://${filePath}`,
        type: 'application/pdf',
        social: Share.Social.WHATSAPP,
        failOnCancel: false,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share PDF via WhatsApp');
      console.error(error);
    }
  };
  
  useEffect(() => {
    if (productData.dn_no) {
      const product = allProducts.find(p => p.dn_no === productData.dn_no);
      setAvailableQty(product ? product.qty : null);
    } else {
      setAvailableQty(null);
    }
  }, [productData.dn_no, allProducts]);

  const remainingQty = availableQty !== null && productData.qty
    ? availableQty - parseInt(productData.qty || '0', 10)
    : availableQty;

  useEffect(() => {
    // Fetch all customers on mount
    const fetchCustomers = async () => {
      try {
        const result = await DatabaseHelper.getAllCustomers();
        const customerList = [];
        for (let i = 0; i < result.rows.length; i++) {
          customerList.push(result.rows.item(i));
        }
        setAllCustomers(customerList);
      } catch (error) {
        console.error('Error loading customers:', error);
      }
    };
    fetchCustomers();
    const fetchProducts = async () => {
      try {
        const result = await DatabaseHelper.getAllProducts();
        const productList = [];
        for (let i = 0; i < result.rows.length; i++) {
          productList.push(result.rows.item(i));
        }
        setAllProducts(productList);
      } catch (error) {
        console.error('Error loading products:', error);
      }
    };
    fetchProducts();
  }, []);

  useEffect(() => {
    if (customerData.name.trim() === '') {
      setFilteredCustomers([]);
      setCustomerMenuVisible(false);
    } else {
      const filtered = allCustomers.filter(c =>
        c.name.toLowerCase().includes(customerData.name.toLowerCase())
      );
      setFilteredCustomers(filtered);
      setCustomerMenuVisible(filtered.length > 0);
    }
  }, [customerData.name, allCustomers]);

  useEffect(() => {
    console.log("productData", productData);
    if (productData.dn_no.trim() === '') {
      setFilteredProducts([]);
      setProductMenuVisible(false);
    } else {
      const filtered = allProducts.filter(p =>
        p.dn_no.toLowerCase().includes(productData.dn_no.toLowerCase())
      );
      setFilteredProducts(filtered);
      setProductMenuVisible(filtered.length > 0);
    }
  }, [productData.dn_no, allProducts]);

  const autoFillProductDetails = async (dnNo) => {
    try {
      const product = await DatabaseHelper.getProductByDnNo(dnNo);
      console.log("prodcut", product);
      if (product) {
        console.log("product found", product);
        setProductData({
          dn_no: product.dn_no,
          color: product.color || '',
          s: product.s?.toString() || '',
          m: product.m?.toString() || '',
          l: product.l?.toString() || '',
          xl: product.xl?.toString() || '',
          xxl: product.xxl?.toString() || '',
          xxxl: product.xxxl?.toString() || '',
          amount: product.amount?.toString() || '',
        });
      } else {
        console.log("product not found", product);
        setProductData({
          dn_no: dnNo,
          color: '',
          s: '', m: '', l: '', xl: '', xxl: '', xxxl: '',
          amount: '',
        });
      }
    } catch (error) {
      console.error('Error auto-filling product details:', error);
    }
  };

  const addItem = () => {
    if (!customerData.name.trim() || !productData.dn_no.trim()) {
      Alert.alert('Error', 'Please fill required fields (customer and DN)');
      return;
    }

    if (!selectedCustomerName) {
      Alert.alert('Error', 'Customer not found. Please add customer first.');
      return;
    }

    // parse per-size quantities
    const s = parseInt(productData.s || '0', 10) || 0;
    const m = parseInt(productData.m || '0', 10) || 0;
    const l = parseInt(productData.l || '0', 10) || 0;
    const xl = parseInt(productData.xl || '0', 10) || 0;
    const xxl = parseInt(productData.xxl || '0', 10) || 0;
    const xxxl = parseInt(productData.xxxl || '0', 10) || 0;

    const totalQty = s + m + l + xl + xxl + xxxl;

    if (totalQty < 1) {
      Alert.alert('Error', 'Enter quantity for at least one size');
      return;
    }

    const amount = parseFloat(productData.amount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Error', 'Rate must be greater than 0');
      return;
    }

    const item = {
      dn_no: productData.dn_no,
      color: productData.color,
      // store individual sizes and total
      s, m, l, xl, xxl, xxxl,
      total_qty: totalQty,
      amount: amount,
      transport_name: productData.transportName,
    };

    setOrderItems([...orderItems, item]);
    setProductData({
      dn_no: '',
      color: '',
      s: '', 
      m: '', 
      l: '', 
      xl: '', 
      xxl: '', 
      xxxl: '',
      qty: '',
      amount: '',
      transportName: '',
    });
    Alert.alert('Success', 'Item added to order');
  };

  const removeItem = (dn_no) => {
    setOrderItems(orderItems.filter(item => item.dn_no !== dn_no));
  };

  const saveOrder = async () => {
    if (orderItems.length === 0) {
      Alert.alert('Error', 'Please add at least one item to the order');
      return;
    }

    setLoading(true);
    try {
      const customer = await DatabaseHelper.getCustomerByName(selectedCustomerName);
      if (!customer) {
        Alert.alert('Error', 'Customer not found');
        return;
      }

      const order = await DatabaseHelper.insertOrder({
        customer_id: customer.id
      });
      console.log("order:", order);
      if (order.insertId) {
        setOrderId(order.insertId);
        console.log("insertId:", order.insertId)
        console.log("orderItems", orderItems);
        const updatedItems = [];
        for (const item of orderItems) {
          let product = await DatabaseHelper.getProductByDnNo(item.dn_no);
          console.log("product ", product)
          if (product) {
            const newQty = product.total_qty - item.total_qty;
            const newS = product.s - item.s;
            const newM = product.m - item.m;
            const newL = product.l - item.l;
            const newXl = product.xl - item.xl;
            const newXxl = product.xxl - item.xxl;
            const newXxxl = product.xxxl - item.xxxl;
            console.log("hereee");
            if (newS < 0 || newM < 0 || newL < 0 || newXl < 0 || newXxl < 0 || newXxxl < 0) {
              Alert.alert('Error', 'Insufficient stock for one or more sizes');
              return;
            }
            console.log("updating qty");

            await DatabaseHelper.updateProductQty(item.dn_no, newQty, {
              s: newS,
              m: newM,
              l: newL,
              xl: newXl,
              xxl: newXxl,
              xxxl: newXxxl,
            });
          }
          let orderItem = await DatabaseHelper.insertOrderItem({
            order_id: order.insertId,
            dn_no: item.dn_no,
            color: item.color,
            s: item.s,
            m: item.m,
            l: item.l,
            xl: item.xl,
            xxl: item.xxl,
            xxxl: item.xxxl,
            qty: item.qty,
            amount: item.amount,
            transport_name: item.transport_name
          });
          console.log("here1", item);


          updatedItems.push({ ...item, id: orderItem.insertId });

          
        }
        setOrderItems(updatedItems);
      }

      // generate PDF for the saved order items and share immediately
      const pdfBase64Result = await generatePDFs(orderItems);
      // const pdfBase64Result = "JVBERi0xLjINJeLjz9MNCjMgMCBvYmoNPDwgDS9MaW5lYXJpemVkIDEgDS9PIDUgDS9IIFsgNzYwIDE1NyBdIA0vTCAzOTA4IA0vRSAzNjU4IA0vTiAxIA0vVCAzNzMxIA0+PiANZW5kb2JqDSAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB4cmVmDTMgMTUgDTAwMDAwMDAwMTYgMDAwMDAgbg0KMDAwMDAwMDY0NCAwMDAwMCBuDQowMDAwMDAwOTE3IDAwMDAwIG4NCjAwMDAwMDEwNjggMDAwMDAgbg0KMDAwMDAwMTIyNCAwMDAwMCBuDQowMDAwMDAxNDEwIDAwMDAwIG4NCjAwMDAwMDE1ODkgMDAwMDAgbg0KMDAwMDAwMTc2OCAwMDAwMCBuDQowMDAwMDAyMTk3IDAwMDAwIG4NCjAwMDAwMDIzODMgMDAwMDAgbg0KMDAwMDAwMjc2OSAwMDAwMCBuDQowMDAwMDAzMTcyIDAwMDAwIG4NCjAwMDAwMDMzNTEgMDAwMDAgbg0KMDAwMDAwMDc2MCAwMDAwMCBuDQowMDAwMDAwODk3IDAwMDAwIG4NCnRyYWlsZXINPDwNL1NpemUgMTgNL0luZm8gMSAwIFIgDS9Sb290IDQgMCBSIA0vUHJldiAzNzIyIA0vSURbPGQ3MGY0NmM1YmE0ZmU4YmQ0OWE5ZGQwNTk5YjBiMTUxPjxkNzBmNDZjNWJhNGZlOGJkNDlhOWRkMDU5OWIwYjE1MT5dDT4+DXN0YXJ0eHJlZg0wDSUlRU9GDSAgICAgIA00IDAgb2JqDTw8IA0vVHlwZSAvQ2F0YWxvZyANL1BhZ2VzIDIgMCBSIA0vT3BlbkFjdGlvbiBbIDUgMCBSIC9YWVogbnVsbCBudWxsIG51bGwgXSANL1BhZ2VNb2RlIC9Vc2VOb25lIA0+PiANZW5kb2JqDTE2IDAgb2JqDTw8IC9TIDM2IC9GaWx0ZXIgL0ZsYXRlRGVjb2RlIC9MZW5ndGggMTcgMCBSID4+IA1zdHJlYW0NCkiJYmBg4GVgYPrBAAScFxiwAQ4oLQDE3FDMwODHwKkyubctWLfmpsmimQ5AEYAAAwC3vwe0DWVuZHN0cmVhbQ1lbmRvYmoNMTcgMCBvYmoNNTMgDWVuZG9iag01IDAgb2JqDTw8IA0vVHlwZSAvUGFnZSANL1BhcmVudCAyIDAgUiANL1Jlc291cmNlcyA2IDAgUiANL0NvbnRlbnRzIDEwIDAgUiANL01lZGlhQm94IFsgMCAwIDYxMiA3OTIgXSANL0Nyb3BCb3ggWyAwIDAgNjEyIDc5MiBdIA0vUm90YXRlIDAgDT4+IA1lbmRvYmoNNiAwIG9iag08PCANL1Byb2NTZXQgWyAvUERGIC9UZXh0IF0gDS9Gb250IDw8IC9UVDIgOCAwIFIgL1RUNCAxMiAwIFIgL1RUNiAxMyAwIFIgPj4gDS9FeHRHU3RhdGUgPDwgL0dTMSAxNSAwIFIgPj4gDS9Db2xvclNwYWNlIDw8IC9DczUgOSAwIFIgPj4gDT4+IA1lbmRvYmoNNyAwIG9iag08PCANL1R5cGUgL0ZvbnREZXNjcmlwdG9yIA0vQXNjZW50IDg5MSANL0NhcEhlaWdodCAwIA0vRGVzY2VudCAtMjE2IA0vRmxhZ3MgMzQgDS9Gb250QkJveCBbIC01NjggLTMwNyAyMDI4IDEwMDcgXSANL0ZvbnROYW1lIC9UaW1lc05ld1JvbWFuIA0vSXRhbGljQW5nbGUgMCANL1N0ZW1WIDAgDT4+IA1lbmRvYmoNOCAwIG9iag08PCANL1R5cGUgL0ZvbnQgDS9TdWJ0eXBlIC9UcnVlVHlwZSANL0ZpcnN0Q2hhciAzMiANL0xhc3RDaGFyIDMyIA0vV2lkdGhzIFsgMjUwIF0gDS9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIA0vQmFzZUZvbnQgL1RpbWVzTmV3Um9tYW4gDS9Gb250RGVzY3JpcHRvciA3IDAgUiANPj4gDWVuZG9iag05IDAgb2JqDVsgDS9DYWxSR0IgPDwgL1doaXRlUG9pbnQgWyAwLjk1MDUgMSAxLjA4OSBdIC9HYW1tYSBbIDIuMjIyMjEgMi4yMjIyMSAyLjIyMjIxIF0gDS9NYXRyaXggWyAwLjQxMjQgMC4yMTI2IDAuMDE5MyAwLjM1NzYgMC43MTUxOSAwLjExOTIgMC4xODA1IDAuMDcyMiAwLjk1MDUgXSA+PiANDV0NZW5kb2JqDTEwIDAgb2JqDTw8IC9MZW5ndGggMzU1IC9GaWx0ZXIgL0ZsYXRlRGVjb2RlID4+IA1zdHJlYW0NCkiJdJDBTsMwEETv/oo92ohuvXHsJEeggOCEwDfEIU1SCqIJIimIv2dthyJVQpGc0Xo88+xzL5beZ0DgN4IIq6oCzd8sK43amAyK3GKmTQV+J5YXo4VmjDYNYyOW1w8Ez6PQ4JuwfAkJyr+yXNgSSwt+NU+4Kp+rcg4uy9Q1a6MdarLcpgvUeUGh7RBFSLk1f1n+5FgsHJaZttFqA+tKLJhfZ3kEY+VcoHuUfvui2O3kCL9COSwk1Ok3deMEd6srUCVa2Q7Nftf1Ewar5a4nfxuu4v59NcLMGAKXlcjMLtwj1BsTQCITUSK52cC3IoNGDnto6l5VmEv4YAwjO8VWJ+s2DSeGttw/qmA/PZyLu3vY1p9p0MGZIs2iHdZxjwdNSkzedT0pJiW+CWl5H0O7uu2SB1JLn8rHlMkH2F+/xa20Rjp+nAQ39Ec8c1gz7KJ4T3H7uXnuwvSWl178CDAA/bGPlAplbmRzdHJlYW0NZW5kb2JqDTExIDAgb2JqDTw8IA0vVHlwZSAvRm9udERlc2NyaXB0b3IgDS9Bc2NlbnQgOTA1IA0vQ2FwSGVpZ2h0IDAgDS9EZXNjZW50IC0yMTEgDS9GbGFncyAzMiANL0ZvbnRCQm94IFsgLTYyOCAtMzc2IDIwMzQgMTA0OCBdIA0vRm9udE5hbWUgL0FyaWFsLEJvbGQgDS9JdGFsaWNBbmdsZSAwIA0vU3RlbVYgMTMzIA0+PiANZW5kb2JqDTEyIDAgb2JqDTw8IA0vVHlwZSAvRm9udCANL1N1YnR5cGUgL1RydWVUeXBlIA0vRmlyc3RDaGFyIDMyIA0vTGFzdENoYXIgMTE3IA0vV2lkdGhzIFsgMjc4IDAgMCAwIDAgMCAwIDAgMCAwIDAgMCAwIDAgMjc4IDAgMCAwIDAgMCAwIDAgMCAwIDAgMCAwIDAgMCAwIDAgDTAgMCAwIDAgMCA3MjIgMCA2MTEgMCAwIDAgMCAwIDAgMCAwIDAgNjY3IDAgMCAwIDYxMSAwIDAgMCAwIDAgMCANMCAwIDAgMCAwIDAgNTU2IDAgNTU2IDYxMSA1NTYgMCAwIDYxMSAyNzggMCAwIDAgODg5IDYxMSA2MTEgMCAwIA0wIDU1NiAzMzMgNjExIF0gDS9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIA0vQmFzZUZvbnQgL0FyaWFsLEJvbGQgDS9Gb250RGVzY3JpcHRvciAxMSAwIFIgDT4+IA1lbmRvYmoNMTMgMCBvYmoNPDwgDS9UeXBlIC9Gb250IA0vU3VidHlwZSAvVHJ1ZVR5cGUgDS9GaXJzdENoYXIgMzIgDS9MYXN0Q2hhciAxMjEgDS9XaWR0aHMgWyAyNzggMCAwIDAgMCAwIDAgMCAwIDAgMCAwIDI3OCAwIDI3OCAwIDAgMCAwIDAgMCAwIDAgMCAwIDAgMCAwIDAgMCANMCAwIDAgNjY3IDAgMCAwIDAgMCAwIDAgMjc4IDAgMCAwIDAgMCAwIDAgMCA3MjIgMCAwIDAgMCAwIDAgMCAwIA0wIDAgMCAwIDAgMCA1NTYgNTU2IDUwMCA1NTYgNTU2IDI3OCAwIDU1NiAyMjIgMCAwIDIyMiA4MzMgNTU2IDU1NiANNTU2IDAgMzMzIDUwMCAyNzggNTU2IDUwMCAwIDAgNTAwIF0gDS9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIA0vQmFzZUZvbnQgL0FyaWFsIA0vRm9udERlc2NyaXB0b3IgMTQgMCBSIA0+PiANZW5kb2JqDTE0IDAgb2JqDTw8IA0vVHlwZSAvRm9udERlc2NyaXB0b3IgDS9Bc2NlbnQgOTA1IA0vQ2FwSGVpZ2h0IDAgDS9EZXNjZW50IC0yMTEgDS9GbGFncyAzMiANL0ZvbnRCQm94IFsgLTY2NSAtMzI1IDIwMjggMTAzNyBdIA0vRm9udE5hbWUgL0FyaWFsIA0vSXRhbGljQW5nbGUgMCANL1N0ZW1WIDAgDT4+IA1lbmRvYmoNMTUgMCBvYmoNPDwgDS9UeXBlIC9FeHRHU3RhdGUgDS9TQSBmYWxzZSANL1NNIDAuMDIgDS9UUiAvSWRlbnRpdHkgDT4+IA1lbmRvYmoNMSAwIG9iag08PCANL1Byb2R1Y2VyIChBY3JvYmF0IERpc3RpbGxlciA0LjA1IGZvciBXaW5kb3dzKQ0vQ3JlYXRvciAoTWljcm9zb2Z0IFdvcmQgOS4wKQ0vTW9kRGF0ZSAoRDoyMDAxMDgyOTA5NTUwMS0wNycwMCcpDS9BdXRob3IgKEdlbmUgQnJ1bWJsYXkpDS9UaXRsZSAoVGhpcyBpcyBhIHRlc3QgUERGIGRvY3VtZW50KQ0vQ3JlYXRpb25EYXRlIChEOjIwMDEwODI5MDk1NDU3KQ0+PiANZW5kb2JqDTIgMCBvYmoNPDwgDS9UeXBlIC9QYWdlcyANL0tpZHMgWyA1IDAgUiBdIA0vQ291bnQgMSANPj4gDWVuZG9iag14cmVmDTAgMyANMDAwMDAwMDAwMCA2NTUzNSBmDQowMDAwMDAzNDI5IDAwMDAwIG4NCjAwMDAwMDM2NTggMDAwMDAgbg0KdHJhaWxlcg08PA0vU2l6ZSAzDS9JRFs8ZDcwZjQ2YzViYTRmZThiZDQ5YTlkZDA1OTliMGIxNTE+PGQ3MGY0NmM1YmE0ZmU4YmQ0OWE5ZGQwNTk5YjBiMTUxPl0NPj4Nc3RhcnR4cmVmDTE3Mw0lJUVPRg0=";
      // if (pdfBase64Result) {
      //   await shareViaWhatsApp(pdfBase64Result);
      // }

      setCustomerData({name: '', phone: '', address: ''});
      setProductData({dn_no: '', color: '', s: '', m: '', l: '', xl: '', xxl: '', xxxl: '', qty: '', amount: ''});
      setOrderItems([]);
      setSelectedCustomerName('');
      
      Alert.alert('Success', 'Order saved successfully', [
        {text: 'OK', onPress: () => navigation.goBack()}
      ]);
    } catch (error) {
      console.error('Error saving order:', error);
      Alert.alert('Error', 'Failed to save order');
    } finally {
      setLoading(false);
    }
  };

  const renderOrderItem = ({item, index}) => (
    <Card style={styles.orderItemCard}>
      <Card.Content>
        <View style={styles.orderItemHeader}>
          <View style={styles.orderItemInfo}>
            <Title style={styles.orderItemTitle}>DN: {item.dn_no}</Title>
            <Paragraph style={styles.orderItemDetails}>
              Color: {item.color}
            </Paragraph>
            <Paragraph style={styles.orderItemDetails}>
              Qty: {item.total_qty} | Rate: ₹{item.amount}
            </Paragraph>
          </View>
          <Button
            mode="outlined"
            onPress={() => removeItem(item.dn_no)}
            style={styles.removeButton}
            labelStyle={styles.removeButtonText}>
            Remove
          </Button>
        </View>
      </Card.Content>
    </Card>
  );

  return (
    <ScrollView style={styles.container}>
      {/* Customer Details Section */}
      <Card style={styles.sectionCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Customer Details</Title>
          <Menu
            visible={customerMenuVisible}
            onDismiss={() => setCustomerMenuVisible(false)}
            anchor={
              <View style={{width: '100%'}}>
                <TextInput
                  label="Customer Name"
                  value={customerData.name}
                  onFocus={() => {
                    if (filteredCustomers.length > 0) setCustomerMenuVisible(true);
                  }}
                  onChangeText={(text) => {
                    setCustomerData({...customerData, name: text});
                  }}
                  style={styles.input}
                  mode="outlined"
                  autoCorrect={false}
                  autoCapitalize="words"
                />
              </View>
            }
            style={{
              width: 350, 
              alignSelf: 'center',
              marginTop: 56,
              zIndex: 10,
            }}
          >
            {filteredCustomers.map(c => (
              <Menu.Item
                key={c.id}
                onPress={() => {
                  setCustomerMenuVisible(false);
                  setCustomerData({
                    name: c.name,
                    phone: c.phone,
                    address: c.address,
                  });
                  setSelectedCustomerName(c.name);
                }}
                title={c.name}
              />
            ))}
          </Menu>
          <TextInput
            label="Phone Number"
            value={customerData.phone}
            style={styles.input}
            mode="outlined"
          />
          <TextInput
            label="Address"
            value={customerData.address}
            style={styles.input}
            mode="outlined"
            multiline
            numberOfLines={3}
          />
        </Card.Content>
      </Card>

      {/* Product Details Section */}
      <Card style={styles.sectionCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Product Details</Title>
          <View style={{position: 'relative'}}>
            <TextInput
              label="DN Number"
              value={productData.dn_no}
              onFocus={() => {
                if (filteredProducts.length > 0) setProductMenuVisible(true);
              }}
              onChangeText={(text) => {
                setProductData({...productData, dn_no: text});
                setProductMenuVisible(true);
                if (text.trim()) {
                  autoFillProductDetails(text.trim());
                }
              }}
              style={[styles.input, {zIndex: 2}]}
              mode="outlined"
              autoCorrect={false}
              autoCapitalize="characters"
            />
            {productMenuVisible && filteredProducts.length > 0 && (
              <View
                style={{
                  position: 'absolute',
                  top: 56, // height of TextInput
                  left: 0,
                  width: '100%',
                  backgroundColor: '#fff',
                  borderRadius: 8,
                  elevation: 6,
                  zIndex: 10,
                  maxHeight: 180,
                }}>
                <ScrollView keyboardShouldPersistTaps="handled">
                  {filteredProducts.map(p => (
                    <Button
                      key={p.id}
                      onPress={() => {
                        setProductMenuVisible(false);
                        setProductData({
                          dn_no: p.dn_no,
                          color: p.color || '',
                          s: p.s?.toString() || '',
                          m: p.m?.toString() || '',
                          l: p.l?.toString() || '',
                          xl: p.xl?.toString() || '',
                          xxl: p.xxl?.toString() || '',
                          xxxl: p.xxxl?.toString() || '',
                          amount: p.amount?.toString() || '',
                        });
                      }}
                      style={{justifyContent: 'flex-start'}}
                      labelStyle={{color: '#333', fontSize: 16, textAlign: 'left'}}
                      contentStyle={{justifyContent: 'flex-start'}}
                    >
                      {p.dn_no}
                    </Button>
                  ))}
                </ScrollView>
              </View>
            )}
          </View>
          <TextInput
            label="Color"
            value={productData.color}
            style={styles.input}
            mode="outlined"
            editable={false}
          />
          
          {/* <View style={{marginBottom: 18}}> */}
            <Text style={{marginBottom: 8, fontWeight: '600'}}>Size Quantities</Text>
            {/* {availableQty !== null && (
              <View style={{position: 'absolute', right: 12, top: 12, flexDirection: 'row', alignItems: 'center'}}>
                <View
                  style={{
                    backgroundColor: remainingQty < 0 ? '#ffebee' : '#e8f5e9',
                    borderRadius: 8,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                  }}>
                  <Paragraph style={{color: remainingQty < 0 ? '#d32f2f' : '#388e3c', fontSize: 12}}>
                    Available: {availableQty - (parseInt(productData.qty || '0', 10) || 0)}
                  </Paragraph>
                </View>
              </View>
            )}
          </View> */}
          <TextInput
            label="Small"
            value={productData.s}
            onChangeText={(t) => setProductData({...productData, s: t.replace(/[^0-9]/g, '')})}
            keyboardType="numeric"
            style={styles.input}
            mode="outlined"
          />

          <TextInput
            label="Medium"
            value={productData.m}
            onChangeText={(t) => setProductData({...productData, m: t.replace(/[^0-9]/g, '')})}
            keyboardType="numeric"
            style={styles.input}
            mode="outlined"
          />

          <TextInput
            label="Large"
            value={productData.l}
            onChangeText={(t) => setProductData({...productData, l: t.replace(/[^0-9]/g, '')})}
            keyboardType="numeric"
            style={styles.input}
            mode="outlined"
          />

          <TextInput
            label="XL"
            value={productData.xl}
            onChangeText={(t) => setProductData({...productData, xl: t.replace(/[^0-9]/g, '')})}
            keyboardType="numeric"
            style={styles.input}
            mode="outlined"
          />

          <TextInput
            label="XXL"
            value={productData.xxl}
            onChangeText={(t) => setProductData({...productData, xxl: t.replace(/[^0-9]/g, '')})}
            keyboardType="numeric"
            style={styles.input}
            mode="outlined"
          />

          <TextInput
            label="XXXL"
            value={productData.xxxl}
            onChangeText={(t) => setProductData({...productData, xxxl: t.replace(/[^0-9]/g, '')})}
            keyboardType="numeric"
            style={styles.input}
            mode="outlined"
          />
          <TextInput
            label="Rate (₹)"
            value={productData.amount}
            style={styles.input}
            mode="outlined"
            editable={false}
          />
          <TextInput
            label="Transport Name"
            value={productData.transportName}
            onChangeText={text => setProductData({...productData, transportName: text})}
            style={styles.input}
            mode="outlined"
          />
          <Button
            mode="contained"
            onPress={addItem}
            style={styles.addItemButton}
            labelStyle={styles.addItemButtonText}>
            Add Item to Order
          </Button>
        </Card.Content>
      </Card>

      {/* Order Items List */}
      {orderItems.length > 0 && (
        <Card style={styles.sectionCard}>
          <Card.Content>
            <Title style={styles.sectionTitle}>Order Items ({orderItems.length})</Title>
            <FlatList
              data={orderItems}
              renderItem={renderOrderItem}
              keyExtractor={(item, index) => (item?.id ? item.id.toString() : index.toString())}
              scrollEnabled={false}
            />
            <View style={styles.totalContainer}>
              <Chip style={styles.totalChip}>
                Total Items: {orderItems.length}
              </Chip>
            </View>
            <Button
              mode="contained"
              onPress={saveOrder}
              style={styles.saveButton}
              labelStyle={styles.saveButtonText}
              loading={loading}
              disabled={loading}>
              {loading ? 'Saving...' : 'Save Order'}
            </Button>
          </Card.Content>
        </Card>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  sectionCard: {
    margin: 16,
    elevation: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
    color: '#333',
  },
  input: {
    marginBottom: 16,
  },
  addItemButton: {
    backgroundColor: '#FF9800',
    marginTop: 8,
  },
  addItemButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  orderItemCard: {
    marginBottom: 8,
    elevation: 2,
  },
  orderItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderItemInfo: {
    flex: 1,
    marginRight: 12,
  },
  orderItemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  orderItemDetails: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  removeButton: {
    borderColor: '#f44336',
  },
  removeButtonText: {
    color: '#f44336',
  },
  totalContainer: {
    alignItems: 'center',
    marginVertical: 16,
  },
  totalChip: {
    backgroundColor: '#FF9800',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    marginTop: 8,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default CreateOrderScreen;

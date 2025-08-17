const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

class ExcelService {
  constructor() {
    this.excelFilePath = path.join(__dirname, 'fleet_data.xlsx');
    this.initializeExcelFile();
  }

  // Initialize Excel file if it doesn't exist
  initializeExcelFile() {
    if (!fs.existsSync(this.excelFilePath)) {
      const workbook = XLSX.utils.book_new();
      
      // Create headers for the worksheet
      const headers = [
        'ID',
        'Tag Name',
        'Registration Number',
        'IMEI',
        'Track Type',
        'Driver Name',
        'Mobile Number',
        'License Number',
        'Created At',
        'Updated At'
      ];

      // Create empty worksheet with headers
      const worksheet = XLSX.utils.aoa_to_sheet([headers]);
      
      // Set column widths
      const columnWidths = [
        { wch: 5 },   // ID
        { wch: 15 },  // Tag Name
        { wch: 20 },  // Registration Number
        { wch: 20 },  // IMEI
        { wch: 12 },  // Track Type
        { wch: 25 },  // Driver Name
        { wch: 15 },  // Mobile Number
        { wch: 20 },  // License Number
        { wch: 20 },  // Created At
        { wch: 20 }   // Updated At
      ];
      worksheet['!cols'] = columnWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Fleet Data');
      
      // Write to file
      XLSX.writeFile(workbook, this.excelFilePath);
      console.log('✅ Excel file created:', this.excelFilePath);
    }
  }

  // Read all vehicles from Excel
  readVehiclesFromExcel() {
    try {
      if (!fs.existsSync(this.excelFilePath)) {
        return [];
      }

      const workbook = XLSX.readFile(this.excelFilePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to JSON, skip header row
      const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
      
      // Remove header row and convert to vehicle objects
      const vehicles = jsonData.slice(1).map(row => ({
        id: parseInt(row[0]) || 0,
        vehicle: {
          tagName: row[1] || '',
          regNo: row[2] || '',
          imei: row[3] || '',
          trackType: row[4] || ''
        },
        driver: {
          name: row[5] || '',
          mobile: row[6] || '',
          licenceno: row[7] || ''
        },
        createdAt: row[8] || new Date().toISOString(),
        updatedAt: row[9] || new Date().toISOString()
      })).filter(vehicle => vehicle.id > 0); // Filter out empty rows

      return vehicles;
    } catch (error) {
      console.error('❌ Error reading Excel file:', error);
      return [];
    }
  }

  // Write vehicles to Excel
  writeVehiclesToExcel(vehicles) {
    try {
      const workbook = XLSX.utils.book_new();
      
      // Convert vehicles to array format for Excel
      const excelData = vehicles.map(vehicle => [
        vehicle.id,
        vehicle.vehicle.tagName,
        vehicle.vehicle.regNo,
        vehicle.vehicle.imei,
        vehicle.vehicle.trackType,
        vehicle.driver.name,
        vehicle.driver.mobile,
        vehicle.driver.licenceno,
        vehicle.createdAt,
        vehicle.updatedAt
      ]);

      // Add headers
      const headers = [
        'ID',
        'Tag Name',
        'Registration Number',
        'IMEI',
        'Track Type',
        'Driver Name',
        'Mobile Number',
        'License Number',
        'Created At',
        'Updated At'
      ];

      const worksheetData = [headers, ...excelData];
      const worksheet = XLSX.utils.aoa_to_sheet(worksheetData);

      // Set column widths
      const columnWidths = [
        { wch: 5 },   // ID
        { wch: 15 },  // Tag Name
        { wch: 20 },  // Registration Number
        { wch: 20 },  // IMEI
        { wch: 12 },  // Track Type
        { wch: 25 },  // Driver Name
        { wch: 15 },  // Mobile Number
        { wch: 20 },  // License Number
        { wch: 20 },  // Created At
        { wch: 20 }   // Updated At
      ];
      worksheet['!cols'] = columnWidths;

      // Add worksheet to workbook
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Fleet Data');
      
      // Write to file
      XLSX.writeFile(workbook, this.excelFilePath);
      console.log('✅ Excel file updated successfully');
      return true;
    } catch (error) {
      console.error('❌ Error writing to Excel file:', error);
      return false;
    }
  }

  // Add a single vehicle to Excel
  addVehicleToExcel(vehicle) {
    try {
      const vehicles = this.readVehiclesFromExcel();
      vehicles.push(vehicle);
      return this.writeVehiclesToExcel(vehicles);
    } catch (error) {
      console.error('❌ Error adding vehicle to Excel:', error);
      return false;
    }
  }

  // Update a vehicle in Excel
  updateVehicleInExcel(updatedVehicle) {
    try {
      const vehicles = this.readVehiclesFromExcel();
      const index = vehicles.findIndex(v => v.id === updatedVehicle.id);
      
      if (index !== -1) {
        vehicles[index] = updatedVehicle;
        return this.writeVehiclesToExcel(vehicles);
      }
      return false;
    } catch (error) {
      console.error('❌ Error updating vehicle in Excel:', error);
      return false;
    }
  }

  // Delete a vehicle from Excel
  deleteVehicleFromExcel(vehicleId) {
    try {
      const vehicles = this.readVehiclesFromExcel();
      const filteredVehicles = vehicles.filter(v => v.id !== vehicleId);
      return this.writeVehiclesToExcel(filteredVehicles);
    } catch (error) {
      console.error('❌ Error deleting vehicle from Excel:', error);
      return false;
    }
  }

  // Get Excel file info
  getExcelFileInfo() {
    try {
      if (!fs.existsSync(this.excelFilePath)) {
        return { exists: false };
      }

      const stats = fs.statSync(this.excelFilePath);
      return {
        exists: true,
        path: this.excelFilePath,
        size: stats.size,
        lastModified: stats.mtime,
        sizeInKB: Math.round(stats.size / 1024 * 100) / 100
      };
    } catch (error) {
      console.error('❌ Error getting Excel file info:', error);
      return { exists: false, error: error.message };
    }
  }

  // Export Excel file for download
  getExcelFileBuffer() {
    try {
      if (!fs.existsSync(this.excelFilePath)) {
        return null;
      }
      return fs.readFileSync(this.excelFilePath);
    } catch (error) {
      console.error('❌ Error reading Excel file buffer:', error);
      return null;
    }
  }
}

module.exports = ExcelService; 